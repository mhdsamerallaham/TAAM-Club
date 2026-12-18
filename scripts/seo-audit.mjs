#!/usr/bin/env node
/**
 * TAAM Club — Comprehensive SEO & Indexing Audit Script (Node 18+, zero dependencies)
 * Usage:
 *   node scripts/seo-audit.mjs
 *   node scripts/seo-audit.mjs --base-url https://www.taamclub.com
 *   node scripts/seo-audit.mjs --base-url http://localhost:4173 --skip-variants
 */

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const baseUrlIdx = args.indexOf('--base-url');
const BASE_URL = (baseUrlIdx >= 0 && args[baseUrlIdx + 1] ? args[baseUrlIdx + 1] : 'https://www.taamclub.com').replace(
  /\/+$/,
  '',
);
const SKIP_VARIANTS = args.includes('--skip-variants');

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const GOOGLEBOT_UA = 'Googlebot/2.1 (+http://www.google.com/bot.html)';

const ORIGIN = new URL(BASE_URL).origin;
const HOST = new URL(BASE_URL).host;

async function fetchManual(url, ua) {
  const chain = [];
  let currentUrl = url;
  let status = 0;
  let headers = new Headers();
  let body = '';

  for (let hop = 0; hop < 6; hop += 1) {
    try {
      const resp = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: { 'User-Agent': ua, Accept: 'text/html,application/xml;q=0.9,*/*;q=0.8' },
      });
      status = resp.status;
      headers = resp.headers;
      const loc = resp.headers.get('location');
      if (status >= 300 && status < 400 && loc) {
        const nextUrl = new URL(loc, currentUrl).toString();
        chain.push({ status, from: currentUrl, to: nextUrl });
        currentUrl = nextUrl;
        continue;
      }
      body = await resp.text();
      break;
    } catch (err) {
      return {
        initialStatus: status || 0,
        finalStatus: 0,
        chain,
        finalUrl: currentUrl,
        headers,
        body: '',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return {
    initialStatus: chain.length > 0 ? chain[0].status : status,
    finalStatus: status,
    chain,
    finalUrl: currentUrl,
    headers,
    body,
    error: null,
  };
}

function extractTagAttr(html, regex) {
  const m = html.match(regex);
  return m ? m[1].trim() : '';
}

function parseHtmlSignals(html) {
  const title = extractTagAttr(html, /<title[^>]*>([\s\S]*?)<\/title>/i).replace(/\s+/g, ' ');
  const description = extractTagAttr(
    html,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i,
  ) || extractTagAttr(
    html,
    /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["'][^>]*>/i,
  );
  const canonical =
    extractTagAttr(html, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["'][^>]*>/i) ||
    extractTagAttr(html, /<link[^>]+href=["']([^"']*)["'][^>]+rel=["']canonical["'][^>]*>/i);
  const metaRobots =
    extractTagAttr(html, /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']*)["'][^>]*>/i) ||
    extractTagAttr(html, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']robots["'][^>]*>/i);

  const h1Matches = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) || [];
  const hreflangs = [];
  const hlRegex = /<link[^>]+rel=["']alternate["'][^>]*>/gi;
  for (const tag of html.match(hlRegex) || []) {
    const lang = extractTagAttr(tag, /hreflang=["']([^"']+)["']/i);
    const href = extractTagAttr(tag, /href=["']([^"']+)["']/i);
    if (lang && href) hreflangs.push(`${lang}:${href}`);
  }

  // Extract internal links from HTML
  const internalLinks = new Set();
  const aRegex = /<a[^>]+href=["']([^"'#?]+)["']/gi;
  for (const m of html.matchAll(aRegex)) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) continue;
    try {
      const resolved = new URL(raw, ORIGIN);
      if (resolved.host === HOST && !resolved.pathname.startsWith('/api/')) {
        const clean = resolved.pathname.replace(/\/+$/, '') || '/';
        internalLinks.add(clean);
      }
    } catch {
      // ignore invalid URLs
    }
  }

  // Visible text word count (strip scripts, styles, tags)
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = visible ? visible.split(' ').length : 0;

  return {
    title,
    description,
    canonical,
    metaRobots,
    h1Count: h1Matches.length,
    hreflangs,
    wordCount,
    internalLinks: Array.from(internalLinks),
  };
}

async function readSitemapUrls(sitemapUrl, visited = new Set()) {
  if (visited.has(sitemapUrl)) return [];
  visited.add(sitemapUrl);
  const res = await fetchManual(sitemapUrl, BROWSER_UA);
  if (res.finalStatus !== 200 || !res.body) return [];

  const urls = [];
  if (res.body.includes('<sitemapindex')) {
    for (const m of res.body.matchAll(/<loc>(.*?)<\/loc>/gi)) {
      const childUrls = await readSitemapUrls(m[1].trim(), visited);
      urls.push(...childUrls);
    }
  } else {
    for (const m of res.body.matchAll(/<loc>(.*?)<\/loc>/gi)) {
      urls.push(m[1].trim());
    }
  }
  return urls;
}

function csvCell(val) {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

async function main() {
  console.log(`[seo-audit] Hedef: ${BASE_URL}`);
  const sitemapRawUrls = await readSitemapUrls(`${BASE_URL}/sitemap.xml`);
  const sitemapPaths = new Set(
    sitemapRawUrls.map((u) => {
      try {
        return new URL(u).pathname.replace(/\/+$/, '') || '/';
      } catch {
        return '/';
      }
    }),
  );

  // Also crawl homepage internal links to discover URLs not in sitemap
  const homeRes = await fetchManual(`${BASE_URL}/`, BROWSER_UA);
  const homeSignals = parseHtmlSignals(homeRes.body);
  const allPaths = new Set(['/', ...sitemapPaths, ...homeSignals.internalLinks]);

  // Include known private/special paths to test 403/noindex behavior
  const probePaths = ['/personel-portali', '/qr-olusturucu', '/hakkimizda', '/nerede', '/guzide-mertcan'];
  for (const p of probePaths) allPaths.add(p);

  const inboundCounts = new Map();
  for (const p of allPaths) inboundCounts.set(p, 0);
  for (const l of homeSignals.internalLinks) {
    inboundCounts.set(l, (inboundCounts.get(l) || 0) + 1);
  }

  const rows = [];
  const sortedPaths = Array.from(allPaths).sort();

  for (const p of sortedPaths) {
    const targetUrl = p === '/' ? `${BASE_URL}/` : `${BASE_URL}${p}`;
    const [browserRes, botRes] = await Promise.all([
      fetchManual(targetUrl, BROWSER_UA),
      fetchManual(targetUrl, GOOGLEBOT_UA),
    ]);

    const signals = parseHtmlSignals(browserRes.body);
    for (const link of signals.internalLinks) {
      if (link !== p) {
        inboundCounts.set(link, (inboundCounts.get(link) || 0) + 1);
      }
    }

    const expectedCanonical = p === '/' ? 'https://www.taamclub.com/' : `https://www.taamclub.com${p}`;
    const canonicalMismatch =
      browserRes.finalStatus === 200 &&
      !signals.metaRobots.toLowerCase().includes('noindex') &&
      signals.canonical !== expectedCanonical;

    rows.push({
      path: p,
      inSitemap: sitemapPaths.has(p),
      browserStatus: browserRes.initialStatus,
      finalStatus: browserRes.finalStatus,
      botStatus: botRes.initialStatus,
      uaDiff: browserRes.initialStatus !== botRes.initialStatus,
      redirectHops: browserRes.chain.length,
      finalUrl: browserRes.finalUrl,
      canonical: signals.canonical,
      canonicalMismatch,
      metaRobots: signals.metaRobots,
      xRobotsTag: browserRes.headers.get('x-robots-tag') || '',
      title: signals.title,
      description: signals.description,
      h1Count: signals.h1Count,
      hreflangCount: signals.hreflangs.length,
      wordCount: signals.wordCount,
    });
  }

  // Variant tests (http->https, non-www->www, trailing slash, uppercase)
  const variantResults = [];
  if (!SKIP_VARIANTS && BASE_URL.startsWith('https://www.')) {
    const apexHost = HOST.replace(/^www\./, '');
    const variants = [
      { label: 'http->https (apex)', url: `http://${apexHost}/` },
      { label: 'http->https (www)', url: `http://${HOST}/` },
      { label: 'non-www->www', url: `https://${apexHost}/` },
      { label: 'trailing slash (/menu/)', url: `${BASE_URL}/menu/` },
      { label: 'uppercase (/MENU)', url: `${BASE_URL}/MENU` },
      { label: 'query param (/menu?lang=en)', url: `${BASE_URL}/menu?lang=en` },
      { label: 'utm param (/?utm_source=test)', url: `${BASE_URL}/?utm_source=test` },
    ];
    for (const v of variants) {
      const r = await fetchManual(v.url, BROWSER_UA);
      variantResults.push({
        label: v.label,
        url: v.url,
        initialStatus: r.initialStatus,
        hops: r.chain.length,
        finalStatus: r.finalStatus,
        finalUrl: r.finalUrl,
      });
    }
  }

  // Issue grouping
  const blocked403 = rows.filter((r) => r.browserStatus === 403 || r.botStatus === 403);
  const redirects = rows.filter((r) => r.redirectHops > 0);
  const badCanonicals = rows.filter((r) => r.inSitemap && r.canonicalMismatch);
  const thinPages = rows.filter((r) => r.inSitemap && r.finalStatus === 200 && r.wordCount < 300);
  const orphans = rows.filter((r) => r.inSitemap && r.path !== '/' && (inboundCounts.get(r.path) || 0) === 0);

  const titleCounts = new Map();
  const descCounts = new Map();
  for (const r of rows.filter((x) => x.inSitemap && x.finalStatus === 200)) {
    if (r.title) titleCounts.set(r.title, [...(titleCounts.get(r.title) || []), r.path]);
    if (r.description) descCounts.set(r.description, [...(descCounts.get(r.description) || []), r.path]);
  }
  const dupTitles = [...titleCounts.entries()].filter(([, list]) => list.length > 1);
  const dupDescs = [...descCounts.entries()].filter(([, list]) => list.length > 1);

  // Write CSV
  const csvHeader = [
    'path',
    'in_sitemap',
    'browser_status',
    'bot_status',
    'ua_diff',
    'redirect_hops',
    'final_url',
    'canonical',
    'canonical_mismatch',
    'meta_robots',
    'x_robots_tag',
    'title',
    'description',
    'h1_count',
    'hreflang_count',
    'word_count',
    'inbound_links',
  ].join(',');
  const csvLines = [
    csvHeader,
    ...rows.map((r) =>
      [
        r.path,
        r.inSitemap,
        r.browserStatus,
        r.botStatus,
        r.uaDiff,
        r.redirectHops,
        r.finalUrl,
        r.canonical,
        r.canonicalMismatch,
        r.metaRobots,
        r.xRobotsTag,
        r.title,
        r.description,
        r.h1Count,
        r.hreflangCount,
        r.wordCount,
        inboundCounts.get(r.path) || 0,
      ]
        .map(csvCell)
        .join(','),
    ),
  ];
  fs.writeFileSync(path.resolve('seo-audit.csv'), csvLines.join('\n'), 'utf8');

  // Write Markdown Report
  const md = [
    `# SEO & Indexing Audit Report`,
    `- **Target:** ${BASE_URL}`,
    `- **Date:** ${new Date().toISOString()}`,
    `- **Total Audited Paths:** ${rows.length} (Sitemap: ${sitemapPaths.size})`,
    ``,
    `## Summary`,
    `- **403 Blocked (Browser or Googlebot):** ${blocked403.length}`,
    `- **Redirecting URLs:** ${redirects.length} (In sitemap: ${redirects.filter((r) => r.inSitemap).length})`,
    `- **Sitemap Canonical Mismatches:** ${badCanonicals.length}`,
    `- **Thin Content (<300 words, in sitemap):** ${thinPages.length}`,
    `- **Duplicate Titles (in sitemap):** ${dupTitles.length}`,
    `- **Duplicate Descriptions (in sitemap):** ${dupDescs.length}`,
    `- **Orphan Pages (0 inbound links from crawled HTML):** ${orphans.length}`,
    ``,
    `## 1. 403 / Bot UA Differences`,
    blocked403.length === 0
      ? '_None_'
      : blocked403.map((r) => `- \`${r.path}\` — Browser: ${r.browserStatus}, Googlebot: ${r.botStatus}, X-Robots-Tag: \`${r.xRobotsTag}\``).join('\n'),
    ``,
    `## 2. Redirects`,
    redirects.length === 0
      ? '_None_'
      : redirects.map((r) => `- \`${r.path}\` (${r.browserStatus}, ${r.redirectHops} hop, inSitemap=${r.inSitemap}) → \`${r.finalUrl}\``).join('\n'),
    ``,
    `## 3. Sitemap Canonical Mismatches`,
    badCanonicals.length === 0
      ? '_None_'
      : badCanonicals.map((r) => `- \`${r.path}\` → canonical: \`${r.canonical || '(empty)'}\``).join('\n'),
    ``,
    `## 4. Duplicate Titles & Descriptions`,
    dupTitles.length === 0 ? '- Duplicate Titles: None' : dupTitles.map(([t, ps]) => `- Title \`${t}\`: ${ps.join(', ')}`).join('\n'),
    dupDescs.length === 0 ? '- Duplicate Descriptions: None' : dupDescs.map(([d, ps]) => `- Desc \`${d.slice(0, 80)}...\`: ${ps.join(', ')}`).join('\n'),
    ``,
    `## 5. Thin Content (<300 words in prerendered HTML)`,
    thinPages.length === 0
      ? '_None_'
      : thinPages.map((r) => `- \`${r.path}\` — ${r.wordCount} words (H1: ${r.h1Count})`).join('\n'),
    ``,
    `## 6. Orphan Pages`,
    orphans.length === 0 ? '_None_' : orphans.map((r) => `- \`${r.path}\``).join('\n'),
    ``,
    `## 7. Host / Protocol / Slash / Param Variants`,
    variantResults.length === 0
      ? '_Skipped_'
      : variantResults
          .map((v) => `- **${v.label}** (\`${v.url}\`): HTTP ${v.initialStatus} (${v.hops} hops) → ${v.finalStatus} \`${v.finalUrl}\``)
          .join('\n'),
    ``,
  ].join('\n');

  fs.writeFileSync(path.resolve('seo-audit-report.md'), md, 'utf8');
  console.log(md);
}

main().catch((err) => {
  console.error('[seo-audit] Error:', err);
  process.exit(1);
});

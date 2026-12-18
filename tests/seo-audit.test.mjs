import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

function loadTs(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const fn = new Function('exports', 'module', transpiled);
  fn(mod.exports, mod);
  return mod.exports;
}

function collectHtmlFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectHtmlFiles(full, acc);
    else if (entry.name.endsWith('.html') && !entry.name.startsWith('google')) acc.push(full);
  }
  return acc;
}

test('Blog drafts: 6 draft posts are excluded from published list, direct slug lookup, sitemap & prerender', () => {
  const { BLOG_POSTS, getPublishedBlogPosts, getBlogPostBySlug } = loadTs('src/features/blog/posts.ts');
  const drafts = BLOG_POSTS.filter((p) => p.status === 'draft');
  assert.equal(drafts.length, 6, 'Expected exactly 6 draft posts');

  const published = getPublishedBlogPosts();
  for (const d of drafts) {
    assert.ok(!published.some((p) => p.slug === d.slug), `Draft leaked into published list: ${d.slug}`);
    assert.equal(getBlogPostBySlug(d.slug), undefined, `Draft accessible via getBlogPostBySlug: ${d.slug}`);
    assert.ok(
      !fs.existsSync(path.join(DIST, 'blog', d.slug, 'index.html')),
      `Draft was prerendered into dist/blog/${d.slug}`,
    );
  }
});

test('sitemap.xml: has xhtml:link hreflang (tr/en/x-default), no query params, no 301 duplicates, no drafts', () => {
  const xml = fs.readFileSync(path.join(ROOT, 'public', 'sitemap.xml'), 'utf8');
  assert.match(xml, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  const locs = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 25, `Expected at least 25 sitemap URLs, got ${locs.length}`);
  assert.ok(locs.every((u) => !u.includes('?')), 'Sitemap URLs must not contain query params');

  const forbidden = [
    'https://www.taamclub.com/hakkimizda',
    'https://www.taamclub.com/nerede',
    'https://www.taamclub.com/guzide-mertcan',
    'https://www.taamclub.com/blog/gaziosmanpasada-aile-yemegi-nerede-yenir',
    'https://www.taamclub.com/blog/smash-burger-nedir-taam-signature-smash',
  ];
  for (const url of forbidden) {
    assert.ok(!locs.includes(url), `Forbidden/redirect/draft URL in sitemap: ${url}`);
  }

  assert.ok(locs.includes('https://www.taamclub.com/guzide-mertcan-kimdir'), 'Missing /guzide-mertcan-kimdir in sitemap');
  assert.ok(locs.includes('https://www.taamclub.com/taam-club-nedir'), 'Missing /taam-club-nedir in sitemap');

  const trCount = (xml.match(/hreflang="tr"/g) || []).length;
  const enCount = (xml.match(/hreflang="en"/g) || []).length;
  const xdefCount = (xml.match(/hreflang="x-default"/g) || []).length;
  assert.equal(trCount, locs.length);
  assert.equal(enCount, locs.length);
  assert.equal(xdefCount, locs.length);
});

test('Prerendered HTML files: valid canonical, hreflang, JSON-LD, no [DOLDUR] and no AggregateRating', () => {
  const files = collectHtmlFiles(DIST);
  assert.ok(files.length >= 20, `Expected prerendered HTML files in dist/, found ${files.length}`);

  for (const file of files) {
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(DIST, file);

    assert.match(html, /<link rel="canonical" href="https:\/\/www\.taamclub\.com\/[^"]*" \/>/, `Missing canonical in ${rel}`);
    assert.match(html, /hreflang="tr"/, `Missing hreflang=tr in ${rel}`);
    assert.match(html, /hreflang="en"/, `Missing hreflang=en in ${rel}`);
    assert.match(html, /hreflang="x-default"/, `Missing hreflang=x-default in ${rel}`);
    assert.ok(!html.includes('[DOLDUR'), `Placeholder [DOLDUR leaked into live HTML: ${rel}`);
    assert.ok(!html.includes('AggregateRating'), `Self-serving AggregateRating found in ${rel}`);

    const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(ldMatches.length >= 1, `Missing JSON-LD in ${rel}`);
    for (const m of ldMatches) {
      assert.doesNotThrow(() => JSON.parse(m[1]), `Invalid JSON-LD in ${rel}`);
    }
  }
});

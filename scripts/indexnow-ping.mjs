/**
 * TAAM Club — IndexNow URL Notifier (Bing, Yandex, Naver, Seznam)
 * Usage:
 *   npm run indexnow
 *   node scripts/indexnow-ping.mjs https://www.taamclub.com/blog/yeni-yazi
 *
 * NOTE: Google does not use IndexNow (Google relies on sitemap.xml + Search Console).
 * Do NOT use deprecated Google sitemap ping or Google Indexing API for restaurant pages.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const HOST = 'www.taamclub.com';
const KEY_FILE = 'taamclub-indexnow-key.txt';
const KEY_PATH = path.join(ROOT, 'public', KEY_FILE);

function extractUrlsFromSitemap(sitemapPath) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const urls = [];
  const regex = /<loc>([^<]+)<\/loc>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    urls.push(match[1].trim());
  }
  return urls;
}

async function main() {
  if (!fs.existsSync(KEY_PATH)) {
    console.error(`[indexnow] Anahtar dosyası bulunamadı: ${KEY_PATH}`);
    process.exit(1);
  }
  const key = fs.readFileSync(KEY_PATH, 'utf8').trim();
  const cliUrls = process.argv.slice(2).filter((u) => u.startsWith('https://'));

  const sitemapPath = path.join(ROOT, 'public', 'sitemap.xml');
  const urlList = cliUrls.length > 0 ? cliUrls : extractUrlsFromSitemap(sitemapPath);

  if (urlList.length === 0) {
    console.log('[indexnow] Gönderilecek URL bulunamadı.');
    return;
  }

  const payload = {
    host: HOST,
    key,
    keyLocation: `https://${HOST}/${KEY_FILE}`,
    urlList,
  };

  console.log(`[indexnow] ${urlList.length} URL IndexNow API'ye gönderiliyor...`);

  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  if (response.ok || response.status === 202) {
    console.log(`[indexnow] Başarılı (HTTP ${response.status}).`);
  } else {
    const text = await response.text();
    console.error(`[indexnow] Hata (HTTP ${response.status}): ${text}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[indexnow] Beklenmeyen hata:', err.message);
  process.exit(1);
});

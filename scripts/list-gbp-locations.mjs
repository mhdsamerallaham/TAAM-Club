/**
 * Google Business Profile Account ID ve Location ID listeleme aracı.
 *
 * Kullanım (yerel .env.local yüklü iken):
 *   node --env-file=.env.local scripts/list-gbp-locations.mjs
 *
 * Not: Önce Admin Panel -> Google Yorumlar -> "Google ile Bağla" akışı tamamlanmış olmalıdır.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const encKeyRaw = process.env.GBP_ENCRYPTION_KEY;
const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;

if (!url || !serviceKey || !encKeyRaw || !clientId || !clientSecret) {
  console.error('Eksik env değişkeni. SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GBP_ENCRYPTION_KEY, GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET gereklidir.');
  process.exit(1);
}

function decryptSecret(encoded) {
  const parts = encoded.split(':');
  const key = /^[0-9a-fA-F]{64}$/.test(encKeyRaw)
    ? Buffer.from(encKeyRaw, 'hex')
    : crypto.createHash('sha256').update(encKeyRaw).digest();
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const ct = Buffer.from(parts[3], 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}

const db = createClient(url, serviceKey, { auth: { persistSession: false } });
const { data: oauth } = await db.from('gbp_oauth').select('refresh_token_enc').eq('id', 1).single();
if (!oauth?.refresh_token_enc) {
  console.error('Bağlı Google refresh token bulunamadı. Önce Admin Panel -> Google Yorumlar üzerinden bağlanın.');
  process.exit(1);
}

const refreshToken = decryptSecret(oauth.refresh_token_enc);
const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  }),
});
const tokenData = await tokenRes.json();
if (!tokenRes.ok || !tokenData.access_token) {
  console.error('Access token alınamadı:', tokenData.error || tokenRes.status);
  process.exit(1);
}

const accRes = await fetch('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', {
  headers: { Authorization: `Bearer ${tokenData.access_token}` },
});
const accData = await accRes.json();
console.log('=== Google Business Profile Hesapları ve Konumları ===');
for (const acc of accData.accounts ?? []) {
  const accountId = acc.name.replace(/^accounts\//, '');
  console.log(`\nHesap: ${acc.accountName || acc.name} | GBP_ACCOUNT_ID=${accountId}`);
  const locRes = await fetch(
    `https://mybusinessbusinessinformation.googleapis.com/v1/accounts/${encodeURIComponent(accountId)}/locations?readMask=name,title,storefrontAddress`,
    { headers: { Authorization: `Bearer ${tokenData.access_token}` } },
  );
  const locData = await locRes.json();
  for (const loc of locData.locations ?? []) {
    const locationId = loc.name.replace(/^locations\//, '').replace(/^accounts\/[^/]+\/locations\//, '');
    console.log(`  - ${loc.title} | GBP_LOCATION_ID=${locationId}`);
  }
}

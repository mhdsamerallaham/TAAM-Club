/**
 * TAAM Club — Kiosk Şifresi scrypt Hash Üretici
 * Kullanım:
 *   npm run staff:hash-kiosk -- "GucluKioskSifresi2026!"
 *
 * Çıkan `scrypt:...` değerini Vercel Environment Variables (STAFF_KIOSK_PASSWORD_HASH) içine yapıştırın.
 */

import crypto from 'node:crypto';

const pwd = process.argv[2];
if (!pwd || pwd.length < 10) {
  console.error('Kullanım: npm run staff:hash-kiosk -- "<en-az-10-karakter-guclu-sifre>"');
  process.exit(1);
}

const salt = crypto.randomBytes(16).toString('hex');
const derived = crypto.scryptSync(pwd, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
console.log(`STAFF_KIOSK_PASSWORD_HASH=scrypt:${salt}:${derived}`);

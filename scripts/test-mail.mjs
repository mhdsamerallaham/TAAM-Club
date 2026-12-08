/**
 * TAAM Club — SMTP Bağlantı ve Test E-postası Doğrulama Script'i
 * Kullanım:
 *   npm run test:mail -- hedef@eposta.com
 *
 * .env.local ve ortam değişkenlerinden SMTP_HOST, SMTP_PORT (465 veya 587),
 * SMTP_USER, SMTP_PASS, SMTP_FROM okur. Şifre hiçbir zaman konsola yazılmaz.
 */

import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();

  const targetEmail = process.argv[2]?.trim();
  if (!targetEmail || !targetEmail.includes('@')) {
    console.error('Kullanım: npm run test:mail -- hedef@eposta.com');
    process.exit(1);
  }

  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || '');
  const user = (process.env.SMTP_USER || '').trim();
  const pass = process.env.SMTP_PASS || '';
  const from = (process.env.SMTP_FROM || user).trim();

  if (!host || !user || !pass) {
    console.error('[HATA] Eksik SMTP ortam değişkenleri: SMTP_HOST, SMTP_USER, SMTP_PASS (.env.local içinde tanımlayın).');
    process.exit(1);
  }

  if (port === 25) {
    console.error('[HATA] Port 25 güvenlik nedeniyle yasaktır. Lütfen SMTP_PORT=465 (SSL) veya 587 (STARTTLS) kullanın.');
    process.exit(1);
  }

  if (port !== 465 && port !== 587) {
    console.error(`[HATA] Geçersiz SMTP_PORT (${port || 'boş'}). Yalnızca 465 (SSL) veya 587 (STARTTLS) desteklenir.`);
    process.exit(1);
  }

  console.log(`[test:mail] Bağlanılıyor -> host=${host}, port=${port} (${port === 465 ? 'SSL' : 'STARTTLS'}), user=${user}`);

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
  });

  try {
    await transporter.verify();
    console.log('[test:mail] ✅ SMTP bağlantısı, TLS ve kimlik doğrulama başarılı.');
  } catch (err) {
    const code = err?.code || 'UNKNOWN';
    const respCode = err?.responseCode || '';
    console.error(`[HATA] SMTP doğrulama başarısız (code=${code} ${respCode}):`, err?.message || err);
    if (String(code).includes('AUTH') || respCode === 535) {
      console.error('→ İpucu: SMTP_USER veya SMTP_PASS hatalı ya da sağlayıcınızda uygulama şifresi (App Password) gerekiyor.');
    } else if (String(code).includes('ETIMEDOUT') || String(code).includes('ECONNREFUSED')) {
      console.error('→ İpucu: SMTP_HOST veya SMTP_PORT (465/587) erişilemiyor; güvenlik duvarı/port ayarını kontrol edin.');
    } else if (String(err?.message || '').toLowerCase().includes('tls') || String(err?.message || '').toLowerCase().includes('ssl')) {
      console.error('→ İpucu: TLS/SSL uyuşmazlığı. 465 için SSL, 587 için STARTTLS kullanılmalıdır.');
    }
    process.exit(1);
  }

  try {
    const info = await transporter.sendMail({
      from,
      to: targetEmail,
      subject: 'TAAM Club — SMTP Test E-postası',
      text: `Bu e-posta TAAM Club Personel Mesai Takip modülünün SMTP test scripti tarafından gönderildi.\nTarih (UTC): ${new Date().toISOString()}`,
    });
    console.log(`[test:mail] ✅ Test e-postası gönderildi -> ${targetEmail} (messageId=${info.messageId})`);
  } catch (err) {
    console.error('[HATA] Test e-postası gönderilemedi:', err?.message || err);
    process.exit(1);
  }
}

main();

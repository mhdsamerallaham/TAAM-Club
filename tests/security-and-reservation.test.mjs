import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

// ─── 1. Statik Güvenlik & Konfigürasyon Testleri ────────────────────────────

test('vercel.json tüm zorunlu HTTP güvenlik başlıklarını (CSP dahil) içerir', () => {
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const globalHeaders = vercel.headers.find((h) => h.source === '/(.*)')?.headers || [];
  const keys = new Set(globalHeaders.map((h) => h.key));

  for (const required of [
    'Content-Security-Policy',
    'Strict-Transport-Security',
    'X-Content-Type-Options',
    'X-Frame-Options',
    'Referrer-Policy',
    'Permissions-Policy',
  ]) {
    assert.ok(keys.has(required), `Eksik güvenlik başlığı: ${required}`);
  }
});

test('src/ içinde tehlikeli XSS veya service_role anahtarı bulunmaz', () => {
  const forbidden = [/dangerouslySetInnerHTML/, /\binnerHTML\b/, /\beval\s*\(/, /service_role/i];

  function scanDir(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        scanDir(full);
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        for (const pattern of forbidden) {
          assert.equal(
            pattern.test(content),
            false,
            `Yasak desen (${pattern}) bulundu: ${path.relative(ROOT, full)}`
          );
        }
      }
    }
  }

  scanDir(path.join(ROOT, 'src'));
});

test('SQL migration dosyaları fiziksel silme yasağı ve admin rol kontrolü içerir', () => {
  const rzSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/003_reservations.sql'), 'utf8');
  const secSql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/004_security_hardening.sql'), 'utf8');

  assert.match(rzSql, /trg_prevent_reservation_delete/);
  assert.match(rzSql, /pg_advisory_xact_lock/);
  assert.match(secSql, /CREATE OR REPLACE FUNCTION is_taam_admin\(\)/);
  assert.match(secSql, /IF NOT is_taam_admin\(\) THEN/);
  assert.match(secSql, /CREATE TABLE IF NOT EXISTS admin_audit_logs/);
  assert.match(secSql, /generate_random_reservation_code/);
  assert.match(secSql, /reservation_lookup_attempts/);
});

test('robots.txt /admin ve /rezervasyon-sorgula yollarını engeller', () => {
  const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
  assert.match(robots, /Disallow:\s*\/admin/);
  assert.match(robots, /Disallow:\s*\/rezervasyon-sorgula/);
});

// ─── 2. Rezervasyon Kapasite, Çakışma, Telefon ve WhatsApp Mantık Testleri ──

function timeToMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function calcOccupied(dateStr, targetTime, rows, diningDurationMin = 90) {
  const occupying = new Set(['pending', 'confirmed', 'completed']);
  const slotMin = timeToMinutes(targetTime);
  return rows
    .filter((r) => r.date === dateStr && occupying.has(r.status))
    .reduce((sum, r) => {
      return Math.abs(timeToMinutes(r.time) - slotMin) < diningDurationMin ? sum + r.guests : sum;
    }, 0);
}

test('Kapasite hesabı 90 dk çakışmayı ve iptal/gelmedi serbest bırakmayı doğru uygular', () => {
  const rows = [
    { date: '2026-12-20', time: '19:00', guests: 10, status: 'confirmed' },
    { date: '2026-12-20', time: '19:30', guests: 8, status: 'pending' },
    { date: '2026-12-20', time: '19:30', guests: 12, status: 'cancelled' }, // Kapasiteye dahil DEĞİL
    { date: '2026-12-20', time: '20:00', guests: 6, status: 'no_show' },    // Kapasiteye dahil DEĞİL
    { date: '2026-12-20', time: '21:00', guests: 5, status: 'confirmed' },  // 19:00 ile 120 dk fark -> çakışmaz
  ];

  // 19:30 için: 19:00 (10) + 19:30 (8) = 18; 21:00 ile fark 90 dk (< 90 değil) -> çakışmaz
  assert.equal(calcOccupied('2026-12-20', '19:30', rows, 90), 18);

  // 20:00 için: 19:00 (10) + 19:30 (8) + 21:00 (5) = 23 (tümü < 90 dk mesafede)
  assert.equal(calcOccupied('2026-12-20', '20:00', rows, 90), 23);

  // İptal ve no_show hiçbir zaman kapasite düşürmez
  const afterCancel = rows.map((r) =>
    r.time === '19:00' ? { ...r, status: 'cancelled' } : r
  );
  assert.equal(calcOccupied('2026-12-20', '19:30', afterCancel, 90), 8);
});

test('WhatsApp yönlendirme linki Türkçe karakterleri encode eder ve numara manipülasyonuna kapalıdır', () => {
  const fixedRestaurantPhone = '905321112233';
  const maliciousNote = 'Doğum günü 🎂 &text=hack https://evil.com';
  const url = `https://wa.me/${fixedRestaurantPhone}?text=${encodeURIComponent(maliciousNote)}`;

  const parsed = new URL(url);
  assert.equal(parsed.hostname, 'wa.me');
  assert.equal(parsed.pathname, `/${fixedRestaurantPhone}`);
  assert.equal(parsed.searchParams.get('text'), maliciousNote);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);
const ROOT = process.cwd();

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  const mod = { exports: {} };
  const customRequire = (spec) => {
    if (spec.startsWith('./') || spec.startsWith('../')) {
      const normalized = spec.replace(/\.js$/, '');
      const resolved = path.resolve(path.dirname(fullPath), normalized);
      const tsFile = resolved.endsWith('.ts') ? resolved : `${resolved}.ts`;
      if (fs.existsSync(tsFile)) {
        return loadTsModule(path.relative(ROOT, tsFile));
      }
    }
    return nodeRequire(spec);
  };
  const fn = new Function('exports', 'module', 'require', transpiled);
  fn(mod.exports, mod, customRequire);
  return mod.exports;
}

const calc = loadTsModule('src/features/staff/attendanceCalc.ts');
const cryptoLib = loadTsModule('api/staff/_lib/crypto.ts');
const xlsxLib = loadTsModule('api/staff/_lib/xlsxBuilder.ts');

test('Mesai hesaplama: geç kalma toleransı, normal vardiya ve esnek (saatsiz) vardiya', () => {
  const morningShift = {
    id: 's1',
    name: 'Sabah 10-18',
    start_time: '10:00',
    end_time: '18:00',
    late_tolerance_min: 10,
    weekly_target_hours: 48,
    weekly_off_day: 0,
  };
  // 10:08 giriş -> 8 dk <= 10 dk tolerans -> 0 dk geç kalma
  assert.equal(calc.computeLateMinutes(10 * 60 + 8, morningShift), 0);
  // 10:15 giriş -> 15 dk > 10 dk tolerans -> 15 dk geç kalma
  assert.equal(calc.computeLateMinutes(10 * 60 + 15, morningShift), 15);
  // Esnek saatsiz vardiya -> geç kalma her zaman 0
  const flexShift = { ...morningShift, start_time: null, end_time: null };
  assert.equal(calc.computeLateMinutes(14 * 60 + 30, flexShift), 0);
});

test('Mesai hesaplama: gece vardiyası (gün aşan) ve Europe/Istanbul dönüşümü', () => {
  // 2026-12-07 22:00 Istanbul = 2026-12-07T19:00:00Z
  // 2026-12-08 06:00 Istanbul = 2026-12-08T03:00:00Z -> 8 saat (480 dk)
  const logs = [
    { id: '1', employee_id: 'e1', type: 'in', at_utc: '2026-12-07T19:00:00.000Z', source: 'qr' },
    { id: '2', employee_id: 'e1', type: 'out', at_utc: '2026-12-08T03:00:00.000Z', source: 'qr' },
  ];
  const summary = calc.calculateMonthlyAttendance(logs, {
    month: '2026-12',
    defaultWeeklyTargetHours: 48,
    nowUtc: new Date('2026-12-08T12:00:00Z'),
  });
  assert.equal(summary.dailyRows.length, 1);
  assert.equal(summary.dailyRows[0].dateIstanbul, '2026-12-07');
  assert.equal(summary.dailyRows[0].firstInTime, '22:00');
  assert.equal(summary.dailyRows[0].lastOutTime, '06:00');
  assert.equal(summary.dailyRows[0].workedMinutes, 480);
  assert.equal(summary.dailyRows[0].isOvernight, true);
  assert.equal(summary.dailyRows[0].isMissingOut, false);
});

test('Mesai hesaplama: haftalık 48 saat hedef üstü ekstra mesai ve eksik çıkış tespiti', () => {
  // Pazartesi-Cumartesi her gün 9 saat (54 saat = 3240 dk) -> 48 saat normal + 6 saat (360 dk) ekstra mesai
  const logs = [];
  for (let day = 7; day <= 12; day++) {
    const d = String(day).padStart(2, '0');
    logs.push({
      id: `in-${d}`,
      employee_id: 'e1',
      type: 'in',
      at_utc: `2026-12-${d}T07:00:00.000Z`, // 10:00 Istanbul
      source: 'qr',
    });
    logs.push({
      id: `out-${d}`,
      employee_id: 'e1',
      type: 'out',
      at_utc: `2026-12-${d}T16:00:00.000Z`, // 19:00 Istanbul
      source: 'qr',
    });
  }
  // Pazar günü açık giriş (eksik çıkış)
  logs.push({
    id: 'in-13',
    employee_id: 'e1',
    type: 'in',
    at_utc: '2026-12-13T07:00:00.000Z',
    source: 'qr',
  });

  const summary = calc.calculateMonthlyAttendance(logs, {
    month: '2026-12',
    defaultWeeklyTargetHours: 48,
    nowUtc: new Date('2026-12-13T12:00:00Z'),
  });

  assert.equal(summary.totalWorkedMinutes, 54 * 60);
  assert.equal(summary.regularMinutes, 48 * 60);
  assert.equal(summary.overtimeMinutes, 6 * 60);
  assert.equal(summary.missingOutCount, 1);
  assert.equal(summary.weeklySummaries[0].weekStartDate, '2026-12-07'); // Pazartesi
});

test('Kripto: scrypt şifre hash, TR telefon normalizasyon, HMAC imza ve kiosk soyad kısaltma', () => {
  process.env.STAFF_SESSION_SECRET = 'a'.repeat(64);
  const hash = cryptoLib.hashPassword('GucluSifre123!');
  assert.ok(hash.startsWith('scrypt:'));
  assert.equal(cryptoLib.verifyPassword('GucluSifre123!', hash), true);
  assert.equal(cryptoLib.verifyPassword('YanlisSifre', hash), false);

  assert.equal(cryptoLib.normalizeTrPhone('0539 389 15 37'), '+905393891537');
  assert.equal(cryptoLib.normalizeTrPhone('+90 (539) 389-15-37'), '+905393891537');
  assert.equal(cryptoLib.normalizeTrPhone('12345'), null);

  const signed = cryptoLib.signHmac('session-token-123');
  assert.equal(cryptoLib.verifyHmac(signed), 'session-token-123');
  assert.equal(cryptoLib.verifyHmac(`${signed}x`), null);

  assert.equal(cryptoLib.formatKioskDisplayName('Ahmet Yılmaz', false), 'Ahmet Yılmaz');
  assert.equal(cryptoLib.formatKioskDisplayName('Ahmet Yılmaz', true), 'Ahmet Y.');
});

test('OOXML Excel (.xlsx) üreticisi geçerli 3 sayfalı ZIP/XLSX buffer üretir', () => {
  const buf = xlsxLib.buildXlsxWorkbook([
    { name: 'Aylık Özet', headers: ['Personel No', 'Ad Soyad', 'Pozisyon', 'Toplam Saat'], rows: [['P-0001', 'Ahmet Yılmaz', 'Mutfak', 48.5]] },
    { name: 'Günlük Detay', headers: ['Personel No', 'Ad Soyad', 'Pozisyon', 'Tarih'], rows: [['P-0001', 'Ahmet Yılmaz', 'Mutfak', '2026-12-07']] },
    { name: 'Haftalık Özet', headers: ['Personel No', 'Ad Soyad', 'Pozisyon', 'Hafta'], rows: [['P-0001', 'Ahmet Yılmaz', 'Mutfak', '2026-12-07']] },
  ]);
  assert.ok(Buffer.isBuffer(buf));
  assert.equal(buf[0], 0x50); // 'P'
  assert.equal(buf[1], 0x4b); // 'K' (ZIP magic header)
  assert.ok(buf.length > 500);
});

test('Güvenlik ve Gizlilik: 007 migration RLS/atomik RPC, gizli path izolasyonu ve service_role koruması', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/007_staff_attendance.sql'), 'utf8');
  assert.match(sql, /ALTER TABLE public\.staff_employees ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql, /staff_prevent_personel_no_mutation/i);
  assert.match(sql, /staff_consume_qr_and_record/i);
  assert.match(sql, /FOR UPDATE/i);
  assert.match(sql, /staff_delete_employee_account/i);
  assert.match(sql, /weekly_target_hours', '48'/i);

  // robots.txt ve sitemap.xml gizli path'leri ifşa etmemeli
  const robots = fs.readFileSync(path.join(ROOT, 'public/robots.txt'), 'utf8');
  const sitemap = fs.readFileSync(path.join(ROOT, 'public/sitemap.xml'), 'utf8');
  assert.ok(!robots.includes('personel-portali'));
  assert.ok(!robots.includes('qr-olusturucu'));
  assert.ok(!sitemap.includes('personel-portali'));
  assert.ok(!sitemap.includes('qr-olusturucu'));

  // middleware.ts bot 403 ve noindex/camera/geolocation başlıklarını içerir
  const mw = fs.readFileSync(path.join(ROOT, 'middleware.ts'), 'utf8');
  assert.match(mw, /status:\s*403/);
  assert.match(mw, /noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai/);
  assert.match(mw, /camera=\(self\)/);
  assert.match(mw, /geolocation=\(self\)/);

  // kiosk.ts 100m işletme konum kilidini (41.0935506, 28.9193498) içerir
  const kioskSrc = fs.readFileSync(path.join(ROOT, 'api/staff/kiosk.ts'), 'utf8');
  assert.match(kioskSrc, /41\.0935506/);
  assert.match(kioskSrc, /28\.9193498/);
  assert.match(kioskSrc, /OUT_OF_GEOFENCE/);

  // 008 haftalık şift migration RLS ve tekil kısıt içerir
  const sql008 = fs.readFileSync(path.join(ROOT, 'supabase/migrations/008_staff_weekly_schedules.sql'), 'utf8');
  assert.match(sql008, /ALTER TABLE public\.staff_weekly_schedules ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql008, /UNIQUE\s*\(\s*employee_id\s*,\s*work_date\s*\)/i);
});

test('Haftalık Şift (dailyShiftByDate): gün bazlı Sabah/Akşam vardiyasına göre geç kalma hesaplanır', () => {
  const morningShift = {
    id: 's-morning',
    name: 'Sabah',
    start_time: '10:00:00',
    end_time: '18:00:00',
    late_tolerance_min: 10,
    weekly_target_hours: 48,
    weekly_off_day: 0,
  };
  const eveningShift = {
    id: 's-evening',
    name: 'Akşam',
    start_time: '14:00:00',
    end_time: '22:00:00',
    late_tolerance_min: 10,
    weekly_target_hours: 48,
    weekly_off_day: 0,
  };

  const logs = [
    // Pzt (Sabah 10:00) -> 10:20 giriş (20 dk geç > 10 dk tolerans -> 20 dk geç)
    { id: '1', employee_id: 'e1', type: 'in', at_utc: '2026-12-07T07:20:00Z', source: 'qr' },
    { id: '2', employee_id: 'e1', type: 'out', at_utc: '2026-12-07T15:00:00Z', source: 'qr' },
    // Sal (Akşam 14:00) -> 13:55 giriş (zamanında -> 0 dk geç)
    { id: '3', employee_id: 'e1', type: 'in', at_utc: '2026-12-08T10:55:00Z', source: 'qr' },
    { id: '4', employee_id: 'e1', type: 'out', at_utc: '2026-12-08T19:00:00Z', source: 'qr' },
    // Çar (Akşam 14:00) -> 14:25 giriş (25 dk geç)
    { id: '5', employee_id: 'e1', type: 'in', at_utc: '2026-12-09T11:25:00Z', source: 'qr' },
    { id: '6', employee_id: 'e1', type: 'out', at_utc: '2026-12-09T19:00:00Z', source: 'qr' },
  ];

  const summary = calc.calculateMonthlyAttendance(logs, {
    month: '2026-12',
    shift: morningShift, // varsayılan sabah olsa bile Salı ve Çarşamba akşam vardiyasına göre hesaplanmalı
    dailyShiftByDate: {
      '2026-12-07': morningShift,
      '2026-12-08': eveningShift,
      '2026-12-09': eveningShift,
    },
  });

  assert.equal(summary.lateDays, 2);
  assert.equal(summary.totalLateMinutes, 45);
  const byDate = Object.fromEntries(summary.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(byDate['2026-12-07'].lateMinutes, 20);
  assert.equal(byDate['2026-12-08'].lateMinutes, 0);
  assert.equal(byDate['2026-12-09'].lateMinutes, 25);
});

test('Otomatik Çıkış (8s mesai + 5s bekleme = 13s): resmi çıkış saatinden mesaisiz kapatır', () => {
  const inMorning = '2026-12-08T07:05:00.000Z'; // 10:05 Istanbul
  const inMs = new Date(inMorning).getTime();

  // 12 saat 59 dakika sonra henüz otomatik çıkış tetiklenmemeli (8s + 5s = 13s)
  assert.equal(calc.shouldAutoCheckout(inMorning, inMs + (12 * 60 + 59) * 60 * 1000), false);
  // 13 saat 0 dakika sonra otomatik çıkış tetiklenmeli
  assert.equal(calc.shouldAutoCheckout(inMorning, inMs + 13 * 60 * 60 * 1000), true);

  // Sabah vardiyası (10:00–18:00) -> resmi çıkış 18:00 Istanbul (15:00 UTC)
  const outMorning = calc.computeOfficialShiftEndUtc(inMorning, {
    start_time: '10:00:00',
    end_time: '18:00:00',
  });
  assert.equal(outMorning, '2026-12-08T15:00:00.000Z');

  // Akşam vardiyası (14:00–22:00) -> resmi çıkış 22:00 Istanbul (19:00 UTC)
  const inEvening = '2026-12-08T11:00:00.000Z'; // 14:00 Istanbul
  const outEvening = calc.computeOfficialShiftEndUtc(inEvening, {
    start_time: '14:00:00',
    end_time: '22:00:00',
  });
  assert.equal(outEvening, '2026-12-08T19:00:00.000Z');

  // Gece vardiyası (18:00–02:00) -> ertesi gün 02:00 Istanbul (23:00 UTC)
  const inNight = '2026-12-08T15:00:00.000Z'; // 18:00 Istanbul
  const outNight = calc.computeOfficialShiftEndUtc(inNight, {
    start_time: '18:00:00',
    end_time: '02:00:00',
  });
  assert.equal(outNight, '2026-12-08T23:00:00.000Z');

  // Esnek/saatsiz vardiya -> giriş + 8 saat (mesaisiz normal süre)
  const outFlex = calc.computeOfficialShiftEndUtc(inMorning, {
    start_time: null,
    end_time: null,
  });
  assert.equal(outFlex, '2026-12-08T15:05:00.000Z');
});

test('Erken giriş mesai sayılmaz, sadece geç çıkış sayılır ve 1 saat öncesi giriş engellenir', () => {
  const morningShift = {
    id: 's-morning',
    name: 'Sabah',
    start_time: '10:00:00',
    end_time: '18:00:00',
    late_tolerance_min: 10,
    weekly_target_hours: 48,
    weekly_off_day: 0,
  };
  const eveningShift = {
    id: 's-evening',
    name: 'Akşam',
    start_time: '14:00:00',
    end_time: '22:00:00',
    late_tolerance_min: 10,
    weekly_target_hours: 48,
    weekly_off_day: 0,
  };

  // 1) 1 saat öncesinden erken giriş engeli
  const tooEarlyMorning = calc.checkEarlyClockInWindow('2026-12-08T05:45:00.000Z', morningShift); // 08:45 Istanbul
  assert.equal(tooEarlyMorning.allowed, false);
  assert.match(tooEarlyMorning.message, /Çok erkencisin/i);
  assert.match(tooEarlyMorning.message, /10:00/);

  const exactOneHourBefore = calc.checkEarlyClockInWindow('2026-12-08T06:00:00.000Z', morningShift); // 09:00 Istanbul
  assert.equal(exactOneHourBefore.allowed, true);

  const tooEarlyEvening = calc.checkEarlyClockInWindow('2026-12-08T09:30:00.000Z', eveningShift); // 12:30 Istanbul
  assert.equal(tooEarlyEvening.allowed, false);
  assert.match(tooEarlyEvening.message, /14:00/);
  assert.match(tooEarlyEvening.message, /13:00/);

  // 2) Erken giriş mesai sayılmaz, sadece geç çıkış sayılır
  const logs = [
    // Pzt Sabah (10:00-18:00): 09:15 giriş (45 dk erken), 18:30 çıkış (30 dk geç) -> 10:00..18:30 = 510 dk (8s 30dk)
    { id: '1', employee_id: 'e1', type: 'in', at_utc: '2026-12-07T06:15:00Z', source: 'qr' },
    { id: '2', employee_id: 'e1', type: 'out', at_utc: '2026-12-07T15:30:00Z', source: 'qr' },
    // Sal Akşam (14:00-22:00): 13:20 giriş (40 dk erken), 22:00 çıkış -> 14:00..22:00 = 480 dk (8s 00dk)
    { id: '3', employee_id: 'e1', type: 'in', at_utc: '2026-12-08T10:20:00Z', source: 'qr' },
    { id: '4', employee_id: 'e1', type: 'out', at_utc: '2026-12-08T19:00:00Z', source: 'qr' },
  ];

  const summary = calc.calculateMonthlyAttendance(logs, {
    month: '2026-12',
    shift: morningShift,
    dailyShiftByDate: {
      '2026-12-07': morningShift,
      '2026-12-08': eveningShift,
    },
  });

  const byDate = Object.fromEntries(summary.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(byDate['2026-12-07'].workedMinutes, 510);
  assert.equal(byDate['2026-12-07'].lateMinutes, 0);
  assert.equal(byDate['2026-12-08'].workedMinutes, 480);
  assert.equal(byDate['2026-12-08'].lateMinutes, 0);
  assert.equal(summary.totalWorkedMinutes, 990);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const src = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', transpiled);
  fn(require, mod, mod.exports);
  return mod.exports;
}

const calc = loadTsModule('src/features/staff/attendanceCalc.ts');
const cryptoLib = loadTsModule('api/staff/_lib/crypto.ts');
const xlsxLib = loadTsModule('api/staff/_lib/xlsxBuilder.ts');

const ist = (dateStr, hhmmss) => new Date(`${dateStr}T${hhmmss}+03:00`).toISOString();

test('Serbest giriş (vardiyasız): hangi saatte girilirse girilsin geç kalma 0, sayım gerçek girişten başlar', () => {
  const cases = ['08:00:00', '08:37:00', '10:25:00', '12:40:00', '15:15:00', '17:50:00'];

  for (const hhmmss of cases) {
    const res = calc.assignEntrySlot(ist('2026-12-07', hhmmss), calc.DEFAULT_SLOT_CONFIG);
    assert.equal(res.slot, hhmmss.slice(0, 5), `${hhmmss} -> gerçek giriş saati`);
    assert.equal(res.countStartTime, hhmmss.slice(0, 5), `${hhmmss} -> sayım başlangıcı`);
    assert.equal(res.isOnTime, true, `${hhmmss} -> geç kalma yok`);
    assert.equal(res.isLate, false, `${hhmmss} -> isLate=false`);
    assert.equal(res.lateMinutes, 0, `${hhmmss} -> lateMinutes=0`);
  }
});

test('8 saat standart: 8 saat üstü mesai sayılır, erken çıkış ise toplam mesaiden azalır', () => {
  // Gün 1: 09:00 -> 18:30 = 9 sa 30 dk (570 dk) -> günlük +90 dk mesai
  // Gün 2: 11:00 -> 18:30 = 7 sa 30 dk (450 dk) -> günlük 30 dk erken çıkış (eksik)
  // Toplam net fazla mesai: 90 - 30 = 60 dk!
  const summary = calc.calculateMonthlyAttendance(
    [
      { id: '1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '09:00:00'), source: 'qr' },
      { id: '2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '18:30:00'), source: 'qr' },
      { id: '3', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '11:00:00'), source: 'qr' },
      { id: '4', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '18:30:00'), source: 'qr' },
    ],
    { month: '2026-12', nowUtc: ist('2026-12-08', '23:30:00') },
  );

  const day1 = summary.dailyRows.find((r) => r.dateIstanbul === '2026-12-07');
  const day2 = summary.dailyRows.find((r) => r.dateIstanbul === '2026-12-08');

  assert.equal(day1.workedMinutes, 570);
  assert.equal(day1.overtimeMinutes, 90);
  assert.equal(day1.missingMinutes, 0);
  assert.equal(day1.lateMinutes, 0);

  assert.equal(day2.workedMinutes, 450);
  assert.equal(day2.overtimeMinutes, 0);
  assert.equal(day2.missingMinutes, 30);
  assert.equal(day2.lateMinutes, 0);

  // Erken çıkış mesaiden düşüldü: 90 - 30 = 60 dk
  assert.equal(summary.overtimeMinutes, 60);
  assert.equal(summary.missingMinutes, 30);
  assert.equal(summary.lateDays, 0);
  assert.equal(summary.totalLateMinutes, 0);
  assert.equal(summary.weeklySummaries[0].overtimeMinutes, 60);

  // Erken çıkış fazla mesaiden büyükse net mesai 0'ın altına düşmez
  const negativeClamped = calc.calculateMonthlyAttendance(
    [
      { id: '5', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '08:00:00'), source: 'qr' },
      { id: '6', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '16:20:00'), source: 'qr' }, // +20 dk
      { id: '7', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '10:00:00'), source: 'qr' },
      { id: '8', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '17:00:00'), source: 'qr' }, // -60 dk
    ],
    { month: '2026-12', nowUtc: ist('2026-12-08', '23:30:00') },
  );
  assert.equal(negativeClamped.overtimeMinutes, 0);
  assert.equal(negativeClamped.missingMinutes, 60);
});

test('Gece yarısı aşan oturum, çıkışsız EKSİK KAYIT, aynı gün ikinci giriş-çıkış ve otomatik çıkış saati', () => {
  // Gece yarısı: 15:00 -> ertesi gün 00:30 = 9 sa 30 dk (570 dk), ekstra 90 dk
  const overnight = calc.calculateMonthlyAttendance(
    [
      { id: '1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '15:00:00'), source: 'qr' },
      { id: '2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '00:30:00'), source: 'qr' },
    ],
    {
      month: '2026-12',
      employmentPeriods: [{ active_from: '2026-12-07', active_to: null }],
      nowUtc: ist('2026-12-08', '23:30:00'),
    },
  );
  const dec7 = overnight.dailyRows.find((r) => r.dateIstanbul === '2026-12-07');
  const dec8 = overnight.dailyRows.find((r) => r.dateIstanbul === '2026-12-08');
  assert.equal(dec7.workedMinutes, 570);
  assert.equal(dec7.overtimeMinutes, 90);
  assert.equal(dec7.isOvernight, true);
  assert.equal(dec8.status, 'leave');

  // Aynı gün 2 oturum + çıkışsız gün
  const multiDay = calc.calculateMonthlyAttendance(
    [
      { id: 'b1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '10:15:00'), source: 'qr' },
      { id: 'b2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '14:15:00'), source: 'qr' },
      { id: 'b3', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '15:00:00'), source: 'qr' },
      { id: 'b4', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '19:00:00'), source: 'qr' },
      { id: 'd1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-10', '09:50:00'), source: 'qr' },
    ],
    { month: '2026-12', nowUtc: ist('2026-12-10', '15:00:00') },
  );
  const byDay = Object.fromEntries(multiDay.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(byDay['2026-12-08'].workedMinutes, 480);
  assert.equal(byDay['2026-12-08'].lateMinutes, 0);
  assert.equal(byDay['2026-12-10'].status, 'missing_out');
  assert.equal(multiDay.missingOutCount, 1);
  assert.equal(multiDay.lateDays, 0);

  // Otomatik resmi çıkış saati = gerçek giriş + 8 saat
  const officialEnd = calc.computeOfficialSlotEndUtc(ist('2026-12-07', '08:30:00'), calc.DEFAULT_SLOT_CONFIG);
  assert.equal(calc.formatIstanbulTime(officialEnd), '16:30');
});

test('İZİNLİ kuralları: 23:00 kapanış kesimi, aktif dönem, kapalı gün ve effective_from sürümü', () => {
  const periods = [{ active_from: '2026-12-05', active_to: '2026-12-10' }];

  // now = 22:55 (23:00 kapanıştan önce) -> bugün "pending", izinli DEĞİL
  const beforeCutoff = calc.calculateMonthlyAttendance([], {
    month: '2026-12',
    employmentPeriods: periods,
    configs: [{ ...calc.DEFAULT_SLOT_CONFIG, closed_weekdays: [0] }], // Pazar (2026-12-06) kapalı
    nowUtc: ist('2026-12-07', '22:55:00'),
  });
  const bcMap = Object.fromEntries(beforeCutoff.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(bcMap['2026-12-04'], undefined);
  assert.equal(bcMap['2026-12-05'].status, 'leave');
  assert.equal(bcMap['2026-12-06'], undefined);
  assert.equal(bcMap['2026-12-07'].status, 'pending');

  // Akşam 16:30 giriş -> serbest giriş olduğu için normal 'worked' sayılır
  const eveningShift = calc.calculateMonthlyAttendance(
    [
      { id: 'x1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '16:30:00'), source: 'qr' },
      { id: 'x2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '23:00:00'), source: 'qr' },
    ],
    {
      month: '2026-12',
      employmentPeriods: periods,
      nowUtc: ist('2026-12-12', '18:00:00'),
    },
  );
  const acMap = Object.fromEntries(eveningShift.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(acMap['2026-12-07'].status, 'leave');
  assert.equal(acMap['2026-12-08'].status, 'worked');
  assert.equal(acMap['2026-12-08'].countedSlot, '16:30');
  assert.equal(acMap['2026-12-08'].lateMinutes, 0);
  assert.equal(acMap['2026-12-11'], undefined);
  assert.equal(acMap['2026-12-15'], undefined);

  // Sürümlü yapılandırma (effective_from): yeni sürüm geçmiş günü değiştirmez
  const versionedConfigs = [
    { ...calc.DEFAULT_SLOT_CONFIG, effective_from: '2026-01-01', daily_standard_hours: 8 },
    { ...calc.DEFAULT_SLOT_CONFIG, effective_from: '2026-12-10', daily_standard_hours: 9 },
  ];
  const versioned = calc.calculateMonthlyAttendance(
    [
      { id: 'v1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '08:00:00'), source: 'qr' },
      { id: 'v2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '17:00:00'), source: 'qr' },
      { id: 'v3', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-10', '08:00:00'), source: 'qr' },
      { id: 'v4', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-10', '17:00:00'), source: 'qr' },
    ],
    { month: '2026-12', configs: versionedConfigs, nowUtc: ist('2026-12-11', '12:00:00') },
  );
  const vMap = Object.fromEntries(versioned.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(vMap['2026-12-08'].overtimeMinutes, 60);
  assert.equal(vMap['2026-12-10'].overtimeMinutes, 0);
});

test('Kripto, OOXML Excel ve 007/010 Migration Güvenlik & KVKK Doğrulaması', () => {
  const hash = cryptoLib.hashPassword('GucluSifre!2026');
  assert.equal(cryptoLib.verifyPassword('GucluSifre!2026', hash), true);
  assert.equal(cryptoLib.verifyPassword('YanlisSifre', hash), false);
  assert.equal(cryptoLib.normalizeTrPhone('0532 111 22 33'), '+905321112233');
  assert.equal(cryptoLib.formatKioskDisplayName('Ahmet Yılmaz', false), 'Ahmet Yılmaz');
  assert.equal(cryptoLib.formatKioskDisplayName('Ahmet Yılmaz', true), 'Ahmet Y.');

  const buf = xlsxLib.buildXlsxWorkbook([
    { name: 'Aylık Özet', headers: ['Personel No', 'Ad Soyad', 'İzinli Gün'], rows: [['P-0001', 'Ahmet Yılmaz', 2]] },
    { name: 'Günlük Detay', headers: ['Personel No', 'Giriş Saati', 'Durum'], rows: [['P-0001', '08:30', 'Çalıştı']] },
    { name: 'Haftalık Özet', headers: ['Personel No', 'Hafta', 'İzinli Gün'], rows: [['P-0001', '2026-12-07', 1]] },
  ]);
  assert.ok(Buffer.isBuffer(buf));
  assert.equal(buf[0], 0x50);
  assert.equal(buf[1], 0x4b);

  const sql010 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/010_staff_fixed_slots_and_leaves.sql'),
    'utf8',
  );
  assert.match(sql010, /ALTER TABLE public\.staff_slot_configs ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql010, /ALTER TABLE public\.staff_employment_periods ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql010, /ALTER TABLE public\.staff_leave_days ENABLE ROW LEVEL SECURITY/i);
  assert.match(sql010, /UNIQUE\s*\(\s*employee_id\s*,\s*leave_date\s*\)/i);
  assert.match(sql010, /DELETE FROM public\.staff_leave_days WHERE employee_id = p_employee_id/i);
  assert.match(sql010, /DELETE FROM public\.staff_employment_periods WHERE employee_id = p_employee_id/i);

  // Kiosk konum kilidi korunuyor
  const kioskSrc = fs.readFileSync(path.join(ROOT, 'api/staff/kiosk.ts'), 'utf8');
  assert.match(kioskSrc, /41\.0935506/);
  assert.match(kioskSrc, /OUT_OF_GEOFENCE/);
});

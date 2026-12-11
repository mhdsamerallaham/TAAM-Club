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

test('Sabit giriş slot ataması (tablo-tabanlı sınır değerleri)', () => {
  const cases = [
    ['08:30:00', '10:00', true, 0],
    ['09:15:00', '10:00', true, 0],
    ['10:00:00', '10:00', true, 0],
    ['10:20:00', '10:00', false, 20],
    ['10:59:00', '10:00', false, 59],
    ['11:00:00', '12:00', true, 0],
    ['11:30:00', '12:00', true, 0],
    ['12:40:00', '12:00', false, 40],
    ['13:00:00', '14:00', true, 0],
    ['14:35:00', '14:00', false, 35],
    ['15:59:00', '14:00', false, 119],
  ];

  for (const [hhmmss, expectedSlot, expectedOnTime, expectedLate] of cases) {
    const res = calc.assignEntrySlot(ist('2026-12-07', hhmmss), calc.DEFAULT_SLOT_CONFIG);
    assert.equal(res.slot, expectedSlot, `${hhmmss} -> slot`);
    assert.equal(res.isOnTime, expectedOnTime, `${hhmmss} -> isOnTime`);
    assert.equal(res.lateMinutes, expectedLate, `${hhmmss} -> lateMinutes`);
  }
});

test('Erken gelenin S öncesi süresi sayılmaz; 8+ saat günlük ekstra mesai, 8 altı eksik süre', () => {
  // 12:00 girişi olup 11:00'de gelen, 20:00'de çıkarsa net 8 sa, ekstra 0
  const s1 = calc.calculateMonthlyAttendance(
    [
      { id: '1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '11:00:00'), source: 'qr' },
      { id: '2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '20:00:00'), source: 'qr' },
    ],
    { month: '2026-12', nowUtc: ist('2026-12-07', '23:00:00') },
  );
  assert.equal(s1.dailyRows[0].countedSlot, '12:00');
  assert.equal(s1.dailyRows[0].workedMinutes, 480);
  assert.equal(s1.dailyRows[0].overtimeMinutes, 0);
  assert.equal(s1.dailyRows[0].missingMinutes, 0);

  // 21:00'de çıkarsa net 9 sa, ekstra 1 sa (11:00-12:00 sayılmaz)
  const s2 = calc.calculateMonthlyAttendance(
    [
      { id: '3', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '11:00:00'), source: 'qr' },
      { id: '4', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '21:00:00'), source: 'qr' },
    ],
    { month: '2026-12', nowUtc: ist('2026-12-07', '23:00:00') },
  );
  assert.equal(s2.dailyRows[0].workedMinutes, 540);
  assert.equal(s2.dailyRows[0].overtimeMinutes, 60);

  // Net 7 sa -> ekstra 0, eksik 1 sa (60 dk)
  const s3 = calc.calculateMonthlyAttendance(
    [
      { id: '5', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '10:00:00'), source: 'qr' },
      { id: '6', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '17:00:00'), source: 'qr' },
    ],
    { month: '2026-12', nowUtc: ist('2026-12-07', '23:00:00') },
  );
  assert.equal(s3.dailyRows[0].workedMinutes, 420);
  assert.equal(s3.dailyRows[0].overtimeMinutes, 0);
  assert.equal(s3.dailyRows[0].missingMinutes, 60);
});

test('late_start_mode: actual vs slot davranışı', () => {
  const logs = [
    { id: '1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '10:45:00'), source: 'qr' },
    { id: '2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '18:45:00'), source: 'qr' },
  ];

  // actual: 10:45 -> 18:45 = net 8 sa (480 dk), ekstra 0
  const actual = calc.calculateMonthlyAttendance(logs, {
    month: '2026-12',
    configs: [{ ...calc.DEFAULT_SLOT_CONFIG, late_start_mode: 'actual' }],
    nowUtc: ist('2026-12-07', '23:00:00'),
  });
  assert.equal(actual.dailyRows[0].workedMinutes, 480);
  assert.equal(actual.dailyRows[0].overtimeMinutes, 0);
  assert.equal(actual.dailyRows[0].lateMinutes, 45);

  // slot: 10:00 -> 18:45 = net 8 sa 45 dk (525 dk), ekstra 45 dk
  const slot = calc.calculateMonthlyAttendance(logs, {
    month: '2026-12',
    configs: [{ ...calc.DEFAULT_SLOT_CONFIG, late_start_mode: 'slot' }],
    nowUtc: ist('2026-12-07', '23:00:00'),
  });
  assert.equal(slot.dailyRows[0].workedMinutes, 525);
  assert.equal(slot.dailyRows[0].overtimeMinutes, 45);
  assert.equal(slot.dailyRows[0].lateMinutes, 45);
});

test('Gece yarısı aşan oturum, çıkışsız EKSİK KAYIT, aynı gün ikinci giriş-çıkış ve 4 farklı gün', () => {
  // Gece yarısı: 14:00 -> ertesi gün 00:30 = 10 sa 30 dk (630 dk), ekstra 150 dk
  const overnight = calc.calculateMonthlyAttendance(
    [
      { id: '1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '14:00:00'), source: 'qr' },
      { id: '2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '00:30:00'), source: 'qr' },
    ],
    {
      month: '2026-12',
      employmentPeriods: [{ active_from: '2026-12-07', active_to: null }],
      nowUtc: ist('2026-12-08', '17:00:00'),
    },
  );
  const dec7 = overnight.dailyRows.find((r) => r.dateIstanbul === '2026-12-07');
  const dec8 = overnight.dailyRows.find((r) => r.dateIstanbul === '2026-12-08');
  assert.equal(dec7.workedMinutes, 630);
  assert.equal(dec7.overtimeMinutes, 150);
  assert.equal(dec7.isOvernight, true);
  // Önceki günden gece yarısını aşan oturum 8 Aralık'ın girişi sayılmaz -> 8 Aralık İZİNLİ
  assert.equal(dec8.status, 'leave');

  // Aynı gün 2. giriş-çıkış + farklı 4 gün bağımsız slotlar
  const multiDay = calc.calculateMonthlyAttendance(
    [
      // Pzt 10:05 -> 18:05 (S10 geç 5, net 480)
      { id: 'a1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-07', '10:05:00'), source: 'qr' },
      { id: 'a2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-07', '18:05:00'), source: 'qr' },
      // Sal 12:10 -> 16:10 + 17:00 -> 21:00 (S12 geç 10, toplam 240+240=480)
      { id: 'b1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '12:10:00'), source: 'qr' },
      { id: 'b2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '16:10:00'), source: 'qr' },
      { id: 'b3', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '17:00:00'), source: 'qr' },
      { id: 'b4', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '21:00:00'), source: 'qr' },
      // Çar 14:20 -> 22:20 (S14 geç 20, net 480)
      { id: 'c1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-09', '14:20:00'), source: 'qr' },
      { id: 'c2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-09', '22:20:00'), source: 'qr' },
      // Per 09:50 -> çıkış yok (S10 zamanında, EKSİK KAYIT)
      { id: 'd1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-10', '09:50:00'), source: 'qr' },
    ],
    { month: '2026-12', nowUtc: ist('2026-12-10', '15:00:00') },
  );
  const byDay = Object.fromEntries(multiDay.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(byDay['2026-12-07'].countedSlot, '10:00');
  assert.equal(byDay['2026-12-07'].lateMinutes, 5);
  assert.equal(byDay['2026-12-08'].countedSlot, '12:00');
  assert.equal(byDay['2026-12-08'].lateMinutes, 10);
  assert.equal(byDay['2026-12-08'].workedMinutes, 480);
  assert.equal(byDay['2026-12-09'].countedSlot, '14:00');
  assert.equal(byDay['2026-12-09'].lateMinutes, 20);
  assert.equal(byDay['2026-12-10'].countedSlot, '10:00');
  assert.equal(byDay['2026-12-10'].isOnTime, true);
  assert.equal(byDay['2026-12-10'].status, 'missing_out');
  assert.equal(multiDay.missingOutCount, 1);
  assert.equal(multiDay.lateDays, 3);
});

test('İZİNLİ kuralları: 16:00 kesim, aktif dönem, kapalı gün, kesim sonrası giriş ve effective_from sürümü', () => {
  const periods = [{ active_from: '2026-12-05', active_to: '2026-12-10' }];

  // now = 15:59 (kesimden önce) -> bugün "pending" (henüz giriş yok), izinli DEĞİL
  const beforeCutoff = calc.calculateMonthlyAttendance([], {
    month: '2026-12',
    employmentPeriods: periods,
    configs: [{ ...calc.DEFAULT_SLOT_CONFIG, closed_weekdays: [0] }], // Pazar (2026-12-06) kapalı
    nowUtc: ist('2026-12-07', '15:59:00'),
  });
  const bcMap = Object.fromEntries(beforeCutoff.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(bcMap['2026-12-04'], undefined); // onay tarihinden önce yok
  assert.equal(bcMap['2026-12-05'].status, 'leave'); // 5 Aralık geçmiş -> izinli
  assert.equal(bcMap['2026-12-06'], undefined); // Pazar kapalı gün -> izinli yok
  assert.equal(bcMap['2026-12-07'].status, 'pending'); // kesim öncesi -> henüz giriş yok

  // now = 16:05 (kesimden sonra) -> 7 Aralık İZİNLİ, 11 Aralık (pasif) ve gelecek gün yok
  const afterCutoff = calc.calculateMonthlyAttendance(
    [
      // 8 Aralık 16:30 giriş -> accept_flagged -> kesim sonrası giriş (izinli DEĞİL)
      { id: 'x1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '16:30:00'), source: 'qr' },
      { id: 'x2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '22:30:00'), source: 'qr' },
    ],
    {
      month: '2026-12',
      employmentPeriods: periods,
      nowUtc: ist('2026-12-12', '18:00:00'),
    },
  );
  const acMap = Object.fromEntries(afterCutoff.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(acMap['2026-12-07'].status, 'leave');
  assert.equal(acMap['2026-12-08'].status, 'after_cutoff');
  assert.equal(acMap['2026-12-08'].countedSlot, '14:00');
  assert.equal(acMap['2026-12-11'], undefined); // pasife alındıktan sonra izinli yok
  assert.equal(acMap['2026-12-15'], undefined); // gelecek gün yok

  // Sürümlü yapılandırma (effective_from): yeni sürüm geçmiş günü değiştirmez
  const versionedConfigs = [
    { ...calc.DEFAULT_SLOT_CONFIG, effective_from: '2026-01-01', daily_standard_hours: 8 },
    { ...calc.DEFAULT_SLOT_CONFIG, effective_from: '2026-12-10', daily_standard_hours: 9 },
  ];
  const versioned = calc.calculateMonthlyAttendance(
    [
      { id: 'v1', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-08', '10:00:00'), source: 'qr' },
      { id: 'v2', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-08', '19:00:00'), source: 'qr' },
      { id: 'v3', employee_id: 'e1', type: 'in', at_utc: ist('2026-12-10', '10:00:00'), source: 'qr' },
      { id: 'v4', employee_id: 'e1', type: 'out', at_utc: ist('2026-12-10', '19:00:00'), source: 'qr' },
    ],
    { month: '2026-12', configs: versionedConfigs, nowUtc: ist('2026-12-11', '12:00:00') },
  );
  const vMap = Object.fromEntries(versioned.dailyRows.map((r) => [r.dateIstanbul, r]));
  assert.equal(vMap['2026-12-08'].overtimeMinutes, 60); // 8 sa standart -> 1 sa ekstra
  assert.equal(vMap['2026-12-10'].overtimeMinutes, 0); // 9 sa standart -> 0 ekstra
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
    { name: 'Günlük Detay', headers: ['Personel No', 'Sayılan Giriş Saati', 'Durum'], rows: [['P-0001', '10:00', 'Çalıştı']] },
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

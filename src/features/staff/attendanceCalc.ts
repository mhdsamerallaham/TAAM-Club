import type {
  AttendanceLogRecord,
  DailyAttendanceRow,
  DailyAttendanceStatus,
  MonthlyAttendanceSummary,
  SlotAssignmentResult,
  StaffEmploymentPeriod,
  StaffLeaveDayRecord,
  StaffSlotConfig,
  WeeklyAttendanceSummary,
} from './types.js';

export const ISTANBUL_TZ = 'Europe/Istanbul';

export const DEFAULT_SLOT_CONFIG: StaffSlotConfig = {
  effective_from: '2020-01-01',
  entry_slots: ['10:00', '12:00', '14:00'],
  slot_window_minutes: 60,
  daily_standard_hours: 8,
  late_tolerance_minutes: 0,
  late_start_mode: 'actual',
  early_before_first_slot_to_first: true,
  leave_cutoff_time: '16:00',
  after_cutoff_checkin_mode: 'accept_flagged',
  closed_weekdays: [],
  weekly_target_hours: 45,
};

export interface IstanbulDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number; // 0-59
  second: number; // 0-59
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:MM
  minutesOfDay: number; // 0-1439
  secondsOfDay: number; // 0-86399
}

const istanbulFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ISTANBUL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function toIstanbulParts(dateInput: Date | string): IstanbulDateParts {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  const parts = istanbulFormatter.formatToParts(d);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  const year = get('year');
  const month = get('month');
  const day = get('day');
  let hour = get('hour');
  if (hour === 24) hour = 0;
  const minute = get('minute');
  const second = get('second');

  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dateStr: `${year}-${pad(month)}-${pad(day)}`,
    timeStr: `${pad(hour)}:${pad(minute)}`,
    minutesOfDay: hour * 60 + minute,
    secondsOfDay: hour * 3600 + minute * 60 + second,
  };
}

export function formatIstanbulTime(dateInput: Date | string): string {
  return toIstanbulParts(dateInput).timeStr;
}

export function formatMinutesAsHours(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} sa ${String(m).padStart(2, '0')} dk`;
}

export function minutesToDecimalHours(totalMinutes: number): number {
  return Math.round((Math.max(0, totalMinutes) / 60) * 100) / 100;
}

export function getMondayOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dow = utc.getUTCDay(); // 0=Pazar, 1=Pzt..6=Cmt
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  utc.setUTCDate(utc.getUTCDate() + diffToMonday);
  return utc.toISOString().slice(0, 10);
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function getWeekdayOfDate(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Pazar..6=Cmt
}

export function parseHHMMToMinutes(timeStr: string | null | undefined): number | null {
  if (!timeStr) return null;
  const parts = timeStr.split(':').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
}

function istanbulDateTimeToUtcIso(dateStr: string, hhmm: string): string {
  return new Date(`${dateStr}T${hhmm.slice(0, 5)}:00+03:00`).toISOString();
}

/**
 * Verilen takvim gününde geçerli olan yapılandırma sürümünü seçer (`effective_from <= dateStr`).
 * Sonradan eklenen yeni sürümler geçmiş ayların hesabını değiştirmez.
 */
export function resolveEffectiveSlotConfig(
  dateStr: string,
  configs?: StaffSlotConfig[] | null,
): StaffSlotConfig {
  if (!configs || configs.length === 0) return DEFAULT_SLOT_CONFIG;
  const sorted = [...configs].sort((a, b) => b.effective_from.localeCompare(a.effective_from));
  const matched = sorted.find((c) => c.effective_from <= dateStr);
  return matched ?? sorted[sorted.length - 1] ?? DEFAULT_SLOT_CONFIG;
}

/**
 * SAF FONKSİYON: Çalışan ID'si veya geçmiş kayıt almaz.
 * Gerçek giriş anı `t` için `t >= (S - slot_window_minutes)` olan EN BÜYÜK sabit giriş
 * saatini (S) seçer; hiçbiri uymazsa ilk giriş saatini (10:00) seçer.
 *
 * Sınır kuralı (yarı açık):
 * - t = S (örn. 10:00:00) -> geç kalma 0 dk (zamanında)
 * - t = 11:00:00 -> 12:00 girişi, zamanında
 * - t = 10:59:59 -> 10:00 girişi, 59 dk geç
 *
 * Yuvarlama kuralı:
 * - Geç kalma tam dakika olarak aşağı yuvarlanır: floor(max(0, t - S) / 60 sn).
 * - geç_kaldı = geç_kalma_dk > late_tolerance_minutes.
 */
export function assignEntrySlot(
  entryUtc: Date | string,
  config: StaffSlotConfig = DEFAULT_SLOT_CONFIG,
): SlotAssignmentResult {
  const parts = toIstanbulParts(entryUtc);
  const entryDate = typeof entryUtc === 'string' ? new Date(entryUtc) : entryUtc;
  const entryMs = entryDate.getTime();

  const sortedSlots = [...(config.entry_slots?.length ? config.entry_slots : DEFAULT_SLOT_CONFIG.entry_slots)]
    .map((s) => ({
      label: s.slice(0, 5),
      min: parseHHMMToMinutes(s) ?? 600,
    }))
    .sort((a, b) => a.min - b.min);

  const windowSec = Math.max(1, config.slot_window_minutes ?? 60) * 60;
  let chosen = sortedSlots[0];

  for (const s of sortedSlots) {
    const slotSec = s.min * 60;
    if (parts.secondsOfDay >= slotSec - windowSec) {
      chosen = s;
    }
  }

  const chosenSec = chosen.min * 60;
  const rawLateSec = Math.max(0, parts.secondsOfDay - chosenSec);
  const lateMinutes = Math.floor(rawLateSec / 60);
  const tolerance = Math.max(0, config.late_tolerance_minutes ?? 0);
  const isLate = lateMinutes > tolerance;
  const isOnTime = !isLate;

  const slotStartUtc = istanbulDateTimeToUtcIso(parts.dateStr, chosen.label);
  const slotStartMs = new Date(slotStartUtc).getTime();

  // Sayım başlangıcı ASLA slot başlangıcından (S) önce olamaz (erken gelen S'den sayılır)
  let countStartMs: number;
  if (entryMs <= slotStartMs) {
    countStartMs = slotStartMs;
  } else if (config.late_start_mode === 'slot') {
    countStartMs = slotStartMs;
  } else {
    countStartMs = entryMs;
  }

  const countStartUtc = new Date(countStartMs).toISOString();
  return {
    slot: chosen.label,
    slotMinutesOfDay: chosen.min,
    isOnTime,
    isLate,
    lateMinutes,
    countStartUtc,
    countStartTime: formatIstanbulTime(countStartUtc),
  };
}

/**
 * Verilen giriş anının izinli kesim saatini (`leave_cutoff_time`, varsayılan 16:00) aşıp aşmadığını döner.
 */
export function isAfterLeaveCutoff(
  entryUtc: Date | string,
  config: StaffSlotConfig = DEFAULT_SLOT_CONFIG,
): boolean {
  const parts = toIstanbulParts(entryUtc);
  const cutoffMin = parseHHMMToMinutes(config.leave_cutoff_time) ?? 16 * 60;
  return parts.secondsOfDay >= cutoffMin * 60;
}

export function isEmployeeActiveOnDate(
  dateStr: string,
  periods?: StaffEmploymentPeriod[] | null,
): boolean {
  if (!periods || periods.length === 0) return false;
  return periods.some(
    (p) => dateStr >= p.active_from && (p.active_to === null || dateStr <= p.active_to),
  );
}

export interface PairedSession {
  inLog: AttendanceLogRecord;
  outLog: AttendanceLogRecord | null;
  inParts: IstanbulDateParts;
  outParts: IstanbulDateParts | null;
  rawMinutes: number;
  isOvernight: boolean;
}

export function pairAttendanceSessions(logs: AttendanceLogRecord[]): PairedSession[] {
  const sorted = [...logs].sort(
    (a, b) => new Date(a.at_utc).getTime() - new Date(b.at_utc).getTime(),
  );

  const sessions: PairedSession[] = [];
  let openIn: AttendanceLogRecord | null = null;

  for (const log of sorted) {
    if (log.type === 'in') {
      if (openIn) {
        sessions.push({
          inLog: openIn,
          outLog: null,
          inParts: toIstanbulParts(openIn.at_utc),
          outParts: null,
          rawMinutes: 0,
          isOvernight: false,
        });
      }
      openIn = log;
    } else if (log.type === 'out') {
      if (!openIn) continue;
      const inMs = new Date(openIn.at_utc).getTime();
      const outMs = new Date(log.at_utc).getTime();
      const rawMinutes = Math.max(0, Math.round((outMs - inMs) / 60000));
      const inParts = toIstanbulParts(openIn.at_utc);
      const outParts = toIstanbulParts(log.at_utc);
      sessions.push({
        inLog: openIn,
        outLog: log,
        inParts,
        outParts,
        rawMinutes,
        isOvernight: inParts.dateStr !== outParts.dateStr,
      });
      openIn = null;
    }
  }

  if (openIn) {
    sessions.push({
      inLog: openIn,
      outLog: null,
      inParts: toIstanbulParts(openIn.at_utc),
      outParts: null,
      rawMinutes: 0,
      isOvernight: false,
    });
  }

  return sessions;
}

/**
 * Tek bir takvim günü için oturumlardan günlük çalışma satırını hesaplar.
 */
function computeWorkedDayRow(
  dateStr: string,
  daySessions: PairedSession[],
  config: StaffSlotConfig,
): DailyAttendanceRow {
  const firstSession = daySessions[0];
  const slotInfo = assignEntrySlot(firstSession.inLog.at_utc, config);
  const afterCutoff = isAfterLeaveCutoff(firstSession.inLog.at_utc, config);

  let workedMinutes = 0;
  let isMissingOut = false;
  let isOvernight = false;
  let lastOutIso: string | null = null;
  let lastOutTime: string | null = null;
  const logIds: string[] = [];

  daySessions.forEach((s, idx) => {
    logIds.push(s.inLog.id);
    if (s.outLog) {
      logIds.push(s.outLog.id);
      lastOutIso = s.outLog.at_utc;
      lastOutTime = s.outParts?.timeStr ?? lastOutTime;
      if (s.isOvernight) isOvernight = true;

      const outMs = new Date(s.outLog.at_utc).getTime();
      if (idx === 0) {
        const startMs = new Date(slotInfo.countStartUtc).getTime();
        workedMinutes += Math.max(0, Math.round((outMs - startMs) / 60000));
      } else {
        const inMs = new Date(s.inLog.at_utc).getTime();
        workedMinutes += Math.max(0, Math.round((outMs - inMs) / 60000));
      }
    } else {
      isMissingOut = true;
    }
  });

  const stdMinutes = Math.round((config.daily_standard_hours ?? 8) * 60);
  const hasAnyCompleted = daySessions.some((s) => s.outLog !== null);
  const overtimeMinutes = hasAnyCompleted ? Math.max(0, workedMinutes - stdMinutes) : 0;
  const missingMinutes = hasAnyCompleted ? Math.max(0, stdMinutes - workedMinutes) : 0;

  let status: DailyAttendanceStatus;
  if (isMissingOut) {
    status = 'missing_out';
  } else if (afterCutoff) {
    status = 'after_cutoff';
  } else {
    status = 'worked';
  }

  return {
    dateIstanbul: dateStr,
    firstInIso: firstSession.inLog.at_utc,
    lastOutIso,
    firstInTime: firstSession.inParts.timeStr,
    lastOutTime,
    countedSlot: slotInfo.slot,
    countStartTime: slotInfo.countStartTime,
    isOnTime: slotInfo.isOnTime,
    lateMinutes: slotInfo.lateMinutes,
    workedMinutes,
    overtimeMinutes,
    missingMinutes,
    status,
    isMissingOut,
    isOvernight,
    isAfterCutoff: afterCutoff,
    leaveSource: null,
    sessionsCount: daySessions.length,
    logIds,
  };
}

export interface CalcOptions {
  month: string; // YYYY-MM
  configs?: StaffSlotConfig[] | null;
  employmentPeriods?: StaffEmploymentPeriod[] | null;
  leaveDays?: StaffLeaveDayRecord[] | null;
  isAnonymous?: boolean;
  nowUtc?: Date | string;
}

/**
 * Verilen tarih listesi için (ör. bir ay veya son 35 gün) bir personelin gün bazlı
 * durumunu saf olarak hesaplar.
 */
export function computeDateRangeRows(
  logs: AttendanceLogRecord[],
  dates: string[],
  options: Omit<CalcOptions, 'month'>,
): DailyAttendanceRow[] {
  const nowParts = toIstanbulParts(options.nowUtc ?? new Date());
  const allSessions = pairAttendanceSessions(logs);

  const sessionsByDay = new Map<string, PairedSession[]>();
  for (const s of allSessions) {
    const arr = sessionsByDay.get(s.inParts.dateStr) ?? [];
    arr.push(s);
    sessionsByDay.set(s.inParts.dateStr, arr);
  }

  const leaveByDay = new Map<string, StaffLeaveDayRecord>();
  for (const lv of options.leaveDays ?? []) {
    leaveByDay.set(lv.leave_date, lv);
  }

  const rows: DailyAttendanceRow[] = [];

  for (const dateStr of dates) {
    // Gelecek günler için hiçbir durum üretilmez
    if (dateStr > nowParts.dateStr) continue;

    const cfg = resolveEffectiveSlotConfig(dateStr, options.configs);
    const daySessions = sessionsByDay.get(dateStr);

    if (daySessions && daySessions.length > 0) {
      rows.push(computeWorkedDayRow(dateStr, daySessions, cfg));
      continue;
    }

    // Silinmiş/anonimleşmiş personel için izinli hesaplanmaz
    if (options.isAnonymous) continue;

    // İzinli yalnızca aktif istihdam döneminde hesaplanır
    if (!isEmployeeActiveOnDate(dateStr, options.employmentPeriods)) continue;

    // İşletme kapalı günlerinde izinli yazılmaz
    const dow = getWeekdayOfDate(dateStr);
    if ((cfg.closed_weekdays ?? []).includes(dow)) continue;

    const leaveRec = leaveByDay.get(dateStr);
    // Yönetici veya sistem tarafından açıkça iptal edilmiş (revoked) ise ve giriş yoksa
    // yalnızca manuel iptal edilmişse izinli sayma
    if (leaveRec && leaveRec.status === 'revoked' && leaveRec.revoked_reason === 'yönetici_iptali') {
      continue;
    }

    const cutoffMin = parseHHMMToMinutes(cfg.leave_cutoff_time) ?? 16 * 60;
    const isPastCutoff =
      dateStr < nowParts.dateStr ||
      (dateStr === nowParts.dateStr && nowParts.secondsOfDay >= cutoffMin * 60);

    if (leaveRec && leaveRec.status === 'active') {
      rows.push({
        dateIstanbul: dateStr,
        firstInIso: null,
        lastOutIso: null,
        firstInTime: null,
        lastOutTime: null,
        countedSlot: null,
        countStartTime: null,
        isOnTime: true,
        lateMinutes: 0,
        workedMinutes: 0,
        overtimeMinutes: 0,
        missingMinutes: 0,
        status: 'leave',
        isMissingOut: false,
        isOvernight: false,
        isAfterCutoff: false,
        leaveSource: leaveRec.source,
        sessionsCount: 0,
        logIds: [],
      });
    } else if (isPastCutoff) {
      rows.push({
        dateIstanbul: dateStr,
        firstInIso: null,
        lastOutIso: null,
        firstInTime: null,
        lastOutTime: null,
        countedSlot: null,
        countStartTime: null,
        isOnTime: true,
        lateMinutes: 0,
        workedMinutes: 0,
        overtimeMinutes: 0,
        missingMinutes: 0,
        status: 'leave',
        isMissingOut: false,
        isOvernight: false,
        isAfterCutoff: false,
        leaveSource: 'auto',
        sessionsCount: 0,
        logIds: [],
      });
    } else if (dateStr === nowParts.dateStr) {
      rows.push({
        dateIstanbul: dateStr,
        firstInIso: null,
        lastOutIso: null,
        firstInTime: null,
        lastOutTime: null,
        countedSlot: null,
        countStartTime: null,
        isOnTime: true,
        lateMinutes: 0,
        workedMinutes: 0,
        overtimeMinutes: 0,
        missingMinutes: 0,
        status: 'pending',
        isMissingOut: false,
        isOvernight: false,
        isAfterCutoff: false,
        leaveSource: null,
        sessionsCount: 0,
        logIds: [],
      });
    }
  }

  return rows;
}

/**
 * Tek merkezi aylık/haftalık/günlük hesaplama fonksiyonu.
 * Personel portalı, Admin paneli, Cron ve Excel export AYNI fonksiyonu kullanır.
 */
export function calculateMonthlyAttendance(
  logs: AttendanceLogRecord[],
  options: CalcOptions,
): MonthlyAttendanceSummary {
  const [y, m] = options.month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const monthDates = Array.from({ length: daysInMonth }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`);

  const dailyRows = computeDateRangeRows(logs, monthDates, {
    configs: options.configs,
    employmentPeriods: options.employmentPeriods,
    leaveDays: options.leaveDays,
    isAnonymous: options.isAnonymous,
    nowUtc: options.nowUtc,
  });

  // Ay ile kesişen tüm Pazartesi haftalarını bul
  const weeksInMonth = new Set<string>();
  for (const row of dailyRows) {
    weeksInMonth.add(getMondayOfWeek(row.dateIstanbul));
  }
  const nowParts = toIstanbulParts(options.nowUtc ?? new Date());
  const currentWeekMonday = getMondayOfWeek(nowParts.dateStr);
  if (nowParts.dateStr.startsWith(`${options.month}-`)) {
    weeksInMonth.add(currentWeekMonday);
  }

  // Haftalık toplamlar için o haftalardaki tüm günleri (ay sınırını aşan günler dahil) hesapla
  const weekDatesSet = new Set<string>();
  for (const mon of weeksInMonth) {
    for (let i = 0; i < 7; i += 1) {
      weekDatesSet.add(addDays(mon, i));
    }
  }
  const allWeekDates = Array.from(weekDatesSet).sort();
  const allWeekRows = computeDateRangeRows(logs, allWeekDates, {
    configs: options.configs,
    employmentPeriods: options.employmentPeriods,
    leaveDays: options.leaveDays,
    isAnonymous: options.isAnonymous,
    nowUtc: options.nowUtc,
  });

  const rowsByWeek = new Map<string, DailyAttendanceRow[]>();
  for (const r of allWeekRows) {
    const mon = getMondayOfWeek(r.dateIstanbul);
    const arr = rowsByWeek.get(mon) ?? [];
    arr.push(r);
    rowsByWeek.set(mon, arr);
  }

  const weeklySummaries: WeeklyAttendanceSummary[] = Array.from(weeksInMonth)
    .sort()
    .map((weekStartDate) => {
      const ws = rowsByWeek.get(weekStartDate) ?? [];
      const cfg = resolveEffectiveSlotConfig(weekStartDate, options.configs);
      const targetMinutes = Math.round((cfg.weekly_target_hours ?? 45) * 60);

      let workedMinutes = 0;
      let overtimeMinutes = 0;
      let missingMinutes = 0;
      let lateDays = 0;
      let totalLateMinutes = 0;
      let leaveDays = 0;
      let missingOutCount = 0;

      for (const r of ws) {
        workedMinutes += r.workedMinutes;
        overtimeMinutes += r.overtimeMinutes;
        missingMinutes += r.missingMinutes;
        if (r.lateMinutes > 0 && !r.isOnTime) {
          lateDays += 1;
          totalLateMinutes += r.lateMinutes;
        }
        if (r.status === 'leave') leaveDays += 1;
        if (r.isMissingOut) missingOutCount += 1;
      }

      const regularMinutes = Math.max(0, workedMinutes - overtimeMinutes);

      return {
        weekStartDate,
        weekEndDate: addDays(weekStartDate, 6),
        workedMinutes,
        targetMinutes,
        regularMinutes,
        overtimeMinutes,
        missingMinutes,
        lateDays,
        totalLateMinutes,
        leaveDays,
        missingOutCount,
      };
    });

  let totalWorkedMinutes = 0;
  let overtimeMinutes = 0;
  let missingMinutes = 0;
  let lateDays = 0;
  let totalLateMinutes = 0;
  let leaveDays = 0;
  let missingOutCount = 0;
  let daysWorked = 0;

  for (const r of dailyRows) {
    totalWorkedMinutes += r.workedMinutes;
    overtimeMinutes += r.overtimeMinutes;
    missingMinutes += r.missingMinutes;
    if (r.lateMinutes > 0 && !r.isOnTime) {
      lateDays += 1;
      totalLateMinutes += r.lateMinutes;
    }
    if (r.status === 'leave') leaveDays += 1;
    if (r.isMissingOut) missingOutCount += 1;
    if (r.status === 'worked' || r.status === 'after_cutoff' || r.status === 'missing_out') {
      daysWorked += 1;
    }
  }

  const regularMinutes = Math.max(0, totalWorkedMinutes - overtimeMinutes);
  const currentWeek =
    weeklySummaries.find((w) => w.weekStartDate === currentWeekMonday) ??
    weeklySummaries[weeklySummaries.length - 1] ??
    null;

  return {
    month: options.month,
    totalWorkedMinutes,
    regularMinutes,
    overtimeMinutes,
    missingMinutes,
    lateDays,
    totalLateMinutes,
    leaveDays,
    missingOutCount,
    daysWorked,
    dailyRows,
    weeklySummaries,
    currentWeek,
  };
}

/** 8 saat standart mesai + 5 saat bekleme = 13 saat */
export const AUTO_CHECKOUT_SHIFT_HOURS = 8;
export const AUTO_CHECKOUT_GRACE_HOURS = 5;
export const AUTO_CHECKOUT_TOTAL_MS =
  (AUTO_CHECKOUT_SHIFT_HOURS + AUTO_CHECKOUT_GRACE_HOURS) * 60 * 60 * 1000;

export function shouldAutoCheckout(inUtcIso: string, nowMs = Date.now()): boolean {
  const inMs = new Date(inUtcIso).getTime();
  if (!Number.isFinite(inMs)) return false;
  return nowMs - inMs >= AUTO_CHECKOUT_TOTAL_MS;
}

/**
 * Sabit giriş slotuna göre mesaisiz resmi çıkış saatini (sayım başlangıcı + 8 saat) döner.
 */
export function computeOfficialSlotEndUtc(
  inUtcIso: string,
  config: StaffSlotConfig = DEFAULT_SLOT_CONFIG,
): string {
  const slotInfo = assignEntrySlot(inUtcIso, config);
  const startMs = new Date(slotInfo.countStartUtc).getTime();
  const stdMs = Math.round((config.daily_standard_hours ?? 8) * 60) * 60 * 1000;
  return new Date(startMs + stdMs).toISOString();
}

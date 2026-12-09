import type {
  AttendanceLogRecord,
  DailyAttendanceRow,
  MonthlyAttendanceSummary,
  StaffShift,
  WeeklyAttendanceSummary,
} from './types.js';

export const ISTANBUL_TZ = 'Europe/Istanbul';

const istanbulPartsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: ISTANBUL_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export interface IstanbulDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:MM
  minutesOfDay: number;
}

export function toIstanbulParts(isoUtc: string | Date): IstanbulDateTimeParts {
  const d = typeof isoUtc === 'string' ? new Date(isoUtc) : isoUtc;
  const parts = istanbulPartsFormatter.formatToParts(d);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour === '24' ? '00' : map.hour);
  const minute = Number(map.minute);
  const second = Number(map.second);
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
  };
}

export function formatIstanbulTime(isoUtc: string | Date): string {
  return toIstanbulParts(isoUtc).timeStr;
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

/**
 * Returns the Monday (YYYY-MM-DD) of the ISO week containing `dateStr` (YYYY-MM-DD).
 */
export function getMondayOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dow = utc.getUTCDay(); // 0=Sun, 1=Mon..6=Sat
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

function parseShiftTimeToMinutes(timeStr: string | null | undefined): number | null {
  if (!timeStr) return null;
  const parts = timeStr.split(':').map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
  return parts[0] * 60 + parts[1];
}

/**
 * Computes late minutes for the first clock-in of a shift day.
 * If shift has no start_time (flexible shift), late minutes is always 0.
 */
export function computeLateMinutes(
  firstInMinutesOfDay: number,
  shift: Pick<StaffShift, 'start_time' | 'late_tolerance_min'> | null | undefined,
): number {
  if (!shift || !shift.start_time) return 0;
  const startMin = parseShiftTimeToMinutes(shift.start_time);
  if (startMin === null) return 0;
  const tolerance = Math.max(0, shift.late_tolerance_min ?? 0);

  let delta = firstInMinutesOfDay - startMin;
  // Gece vardiyası kenar durumu: örn. vardiya 22:00 başlıyor, personel 00:15'te giriş yaptı
  if (startMin >= 18 * 60 && firstInMinutesOfDay < 6 * 60) {
    delta = firstInMinutesOfDay + 24 * 60 - startMin;
  }
  if (delta <= tolerance) return 0;
  return delta;
}

export interface CalcOptions {
  month: string; // YYYY-MM (Istanbul calendar month)
  shift?: StaffShift | null;
  /** Gün bazında haftalık şift planı (YYYY-MM-DD -> o günkü vardiya). Varsa varsayılan vardiyayı ezer. */
  dailyShiftByDate?: Record<string, StaffShift | null>;
  defaultWeeklyTargetHours?: number; // Varsayılan 48
  nowUtc?: Date;
}

interface PairedSession {
  inLog: AttendanceLogRecord;
  outLog: AttendanceLogRecord | null;
  inParts: IstanbulDateTimeParts;
  outParts: IstanbulDateTimeParts | null;
  workedMinutes: number;
  isOvernight: boolean;
}

/**
 * Pairs chronological IN/OUT attendance logs into work sessions.
 * - Supports overnight shifts (e.g. 22:00 IN -> next day 06:00 OUT).
 * - Flags unclosed IN records as missingOut (0 counted minutes until closed).
 * - Ignores orphan OUT records safely without crashing.
 */
export function pairAttendanceSessions(logs: AttendanceLogRecord[]): PairedSession[] {
  const sorted = [...logs].sort(
    (a, b) => new Date(a.at_utc).getTime() - new Date(b.at_utc).getTime(),
  );

  const sessions: PairedSession[] = [];
  let openIn: AttendanceLogRecord | null = null;

  for (const log of sorted) {
    if (log.type === 'in') {
      if (openIn) {
        // Önceki giriş kapatılmamış → eksik çıkış olarak kaydet
        const inParts = toIstanbulParts(openIn.at_utc);
        sessions.push({
          inLog: openIn,
          outLog: null,
          inParts,
          outParts: null,
          workedMinutes: 0,
          isOvernight: false,
        });
      }
      openIn = log;
    } else if (log.type === 'out') {
      if (!openIn) {
        // Girişsiz çıkış (ör. ay başı öncesi giriş yapılmış veya hatalı manuel kayıt)
        continue;
      }
      const inMs = new Date(openIn.at_utc).getTime();
      const outMs = new Date(log.at_utc).getTime();
      const diffMin = Math.max(0, Math.round((outMs - inMs) / 60000));
      const inParts = toIstanbulParts(openIn.at_utc);
      const outParts = toIstanbulParts(log.at_utc);
      sessions.push({
        inLog: openIn,
        outLog: log,
        inParts,
        outParts,
        workedMinutes: diffMin,
        isOvernight: inParts.dateStr !== outParts.dateStr,
      });
      openIn = null;
    }
  }

  if (openIn) {
    const inParts = toIstanbulParts(openIn.at_utc);
    sessions.push({
      inLog: openIn,
      outLog: null,
      inParts,
      outParts: null,
      workedMinutes: 0,
      isOvernight: false,
    });
  }

  return sessions;
}

/**
 * Tek bir giriş-çıkış oturumunun geçerli çalışma süresini (dakika) hesaplar.
 * - Erken girişler mesai sayılmaz: planlı/varsayılan vardiya başlangıç saatinden önce
 *   yapılan girişler vardiya başlangıç saatinden itibaren sayılır.
 * - Sadece geç çıkışlar mesai/fazla mesai süresine eklenir.
 * - Esnek (saatsiz) vardiyada giriş saatinden çıkış saatine kadar normal hesaplanır.
 */
export function computeSessionWorkedMinutes(
  session: PairedSession,
  shift: Pick<StaffShift, 'start_time'> | null | undefined,
): number {
  if (!session.outLog) return 0;
  const inMs = new Date(session.inLog.at_utc).getTime();
  const outMs = new Date(session.outLog.at_utc).getTime();
  if (!Number.isFinite(inMs) || !Number.isFinite(outMs) || outMs <= inMs) return 0;

  let effectiveInMs = inMs;
  if (shift?.start_time) {
    const startMin = parseShiftTimeToMinutes(shift.start_time);
    if (startMin !== null) {
      const startHHMM = shift.start_time.slice(0, 5);
      const shiftStartMs = new Date(`${session.inParts.dateStr}T${startHHMM}:00+03:00`).getTime();
      if (Number.isFinite(shiftStartMs) && inMs < shiftStartMs && shiftStartMs - inMs <= 12 * 60 * 60 * 1000) {
        effectiveInMs = shiftStartMs;
      }
    }
  }

  return Math.max(0, Math.round((outMs - effectiveInMs) / 60000));
}

export const EARLY_CLOCK_IN_LIMIT_MIN = 60;

/**
 * Personelin mesai başlangıcından 1 saat (60 dk) öncesinden daha erken giriş yapmasını engeller.
 */
export function checkEarlyClockInWindow(
  nowInput: Date | string,
  shift: Pick<StaffShift, 'start_time' | 'name'> | null | undefined,
  maxEarlyMinutes = EARLY_CLOCK_IN_LIMIT_MIN,
): {
  allowed: boolean;
  shiftStartTime?: string;
  earliestAllowedTime?: string;
  message?: string;
} {
  if (!shift?.start_time) return { allowed: true };
  const startMin = parseShiftTimeToMinutes(shift.start_time);
  if (startMin === null) return { allowed: true };

  const nowDate = typeof nowInput === 'string' ? new Date(nowInput) : nowInput;
  const nowMs = nowDate.getTime();
  if (!Number.isFinite(nowMs)) return { allowed: true };

  const nowParts = toIstanbulParts(nowDate);
  const startHHMM = shift.start_time.slice(0, 5);
  const shiftStartMs = new Date(`${nowParts.dateStr}T${startHHMM}:00+03:00`).getTime();
  if (!Number.isFinite(shiftStartMs)) return { allowed: true };

  const earliestAllowedMs = shiftStartMs - maxEarlyMinutes * 60 * 1000;
  if (nowMs < earliestAllowedMs) {
    const earliestHHMM = formatIstanbulTime(new Date(earliestAllowedMs));
    return {
      allowed: false,
      shiftStartTime: startHHMM,
      earliestAllowedTime: earliestHHMM,
      message: `Çok erkencisin! Mesain ${startHHMM} saatinde başlıyor. Giriş işlemi mesai başlangıcından en fazla 1 saat önce (${earliestHHMM}) yapılabilir.`,
    };
  }

  return { allowed: true, shiftStartTime: startHHMM };
}

/**
 * Single source of truth for attendance calculation across:
 *   - Staff mobile portal UI
 *   - Admin analytics dashboard
 *   - Server-side Excel (.xlsx) export
 */
export function calculateMonthlyAttendance(
  logs: AttendanceLogRecord[],
  options: CalcOptions,
): MonthlyAttendanceSummary {
  const targetHours =
    options.shift?.weekly_target_hours ?? options.defaultWeeklyTargetHours ?? 48;
  const targetMinutes = Math.round(targetHours * 60);

  const allSessions = pairAttendanceSessions(logs);
  const resolveDayShift = (dateStr: string) =>
    options.dailyShiftByDate && dateStr in options.dailyShiftByDate
      ? options.dailyShiftByDate[dateStr]
      : options.shift;

  // Filter sessions whose shift start date (inParts.dateStr) falls inside the selected month
  // OR belongs to the same ISO week as any day in the month for accurate weekly overtime calculation
  const monthPrefix = `${options.month}-`;
  const monthSessions = allSessions.filter((s) => s.inParts.dateStr.startsWith(monthPrefix));

  // Build daily rows for the selected month
  const dailyMap = new Map<string, DailyAttendanceRow>();
  for (const s of monthSessions) {
    const key = s.inParts.dateStr;
    const dayShift = resolveDayShift(key);
    const sessionWorked = computeSessionWorkedMinutes(s, dayShift);
    const existing = dailyMap.get(key);
    if (!existing) {
      const lateMinutes = computeLateMinutes(s.inParts.minutesOfDay, dayShift);
      dailyMap.set(key, {
        dateIstanbul: key,
        firstInIso: s.inLog.at_utc,
        lastOutIso: s.outLog ? s.outLog.at_utc : null,
        firstInTime: s.inParts.timeStr,
        lastOutTime: s.outParts ? s.outParts.timeStr : null,
        workedMinutes: sessionWorked,
        lateMinutes,
        isMissingOut: s.outLog === null,
        isOvernight: s.isOvernight,
        sessionsCount: 1,
        logIds: s.outLog ? [s.inLog.id, s.outLog.id] : [s.inLog.id],
      });
    } else {
      existing.workedMinutes += sessionWorked;
      existing.sessionsCount += 1;
      if (s.outLog) {
        existing.lastOutIso = s.outLog.at_utc;
        existing.lastOutTime = s.outParts ? s.outParts.timeStr : existing.lastOutTime;
        existing.logIds.push(s.inLog.id, s.outLog.id);
      } else {
        existing.isMissingOut = true;
        existing.logIds.push(s.inLog.id);
      }
      if (s.isOvernight) existing.isOvernight = true;
    }
  }

  const dailyRows = Array.from(dailyMap.values()).sort((a, b) =>
    a.dateIstanbul.localeCompare(b.dateIstanbul),
  );

  // Build weekly summaries (Monday -> Sunday) using ALL sessions whose ISO week overlaps the selected month
  // so cross-month weeks compute weekly overtime accurately without double counting or under-counting!
  const weeksInMonth = new Set<string>();
  for (const row of dailyRows) {
    weeksInMonth.add(getMondayOfWeek(row.dateIstanbul));
  }
  const nowParts = toIstanbulParts(options.nowUtc ?? new Date());
  const currentWeekMonday = getMondayOfWeek(nowParts.dateStr);
  if (nowParts.dateStr.startsWith(monthPrefix)) {
    weeksInMonth.add(currentWeekMonday);
  }

  // Group ALL sessions by Monday
  const sessionsByWeek = new Map<string, PairedSession[]>();
  for (const s of allSessions) {
    const mon = getMondayOfWeek(s.inParts.dateStr);
    if (!weeksInMonth.has(mon)) continue;
    const arr = sessionsByWeek.get(mon) ?? [];
    arr.push(s);
    sessionsByWeek.set(mon, arr);
  }

  const weeklySummaries: WeeklyAttendanceSummary[] = Array.from(weeksInMonth)
    .sort()
    .map((weekStartDate) => {
      const ws = sessionsByWeek.get(weekStartDate) ?? [];
      let workedMinutes = 0;
      let missingOutCount = 0;
      const firstInByDay = new Map<string, number>();

      for (const s of ws) {
        const dayShift = resolveDayShift(s.inParts.dateStr);
        workedMinutes += computeSessionWorkedMinutes(s, dayShift);
        if (s.outLog === null) missingOutCount += 1;
        if (!firstInByDay.has(s.inParts.dateStr)) {
          firstInByDay.set(s.inParts.dateStr, s.inParts.minutesOfDay);
        }
      }

      let lateDays = 0;
      let totalLateMinutes = 0;
      for (const [dayKey, firstMin] of firstInByDay.entries()) {
        const dayShift =
          options.dailyShiftByDate && dayKey in options.dailyShiftByDate
            ? options.dailyShiftByDate[dayKey]
            : options.shift;
        const late = computeLateMinutes(firstMin, dayShift);
        if (late > 0) {
          lateDays += 1;
          totalLateMinutes += late;
        }
      }

      const regularMinutes = Math.min(workedMinutes, targetMinutes);
      const overtimeMinutes = Math.max(0, workedMinutes - targetMinutes);

      return {
        weekStartDate,
        weekEndDate: addDays(weekStartDate, 6),
        workedMinutes,
        targetMinutes,
        regularMinutes,
        overtimeMinutes,
        lateDays,
        totalLateMinutes,
        missingOutCount,
      };
    });

  // Monthly totals
  const totalWorkedMinutes = dailyRows.reduce((sum, r) => sum + r.workedMinutes, 0);
  const lateDays = dailyRows.filter((r) => r.lateMinutes > 0).length;
  const totalLateMinutes = dailyRows.reduce((sum, r) => sum + r.lateMinutes, 0);
  const missingOutCount = dailyRows.filter((r) => r.isMissingOut).length;

  // Monthly overtime = sum of weekly overtimes for weeks belonging to this month
  const overtimeMinutes = weeklySummaries.reduce((sum, w) => sum + w.overtimeMinutes, 0);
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
    lateDays,
    totalLateMinutes,
    missingOutCount,
    daysWorked: dailyRows.length,
    dailyRows,
    weeklySummaries,
    currentWeek,
  };
}

/** 8 saat normal mesai + 5 saat bekleme süresi = 13 saat */
export const AUTO_CHECKOUT_SHIFT_HOURS = 8;
export const AUTO_CHECKOUT_GRACE_HOURS = 5;
export const AUTO_CHECKOUT_TOTAL_MS =
  (AUTO_CHECKOUT_SHIFT_HOURS + AUTO_CHECKOUT_GRACE_HOURS) * 60 * 60 * 1000;

/**
 * Giriş yapan personelin 8 saat mesai + 5 saat bekleme (toplam 13 saat) geçmesine rağmen
 * çıkış yapmaması durumunda otomatik çıkış yapılıp yapılmayacağını döndürür.
 */
export function shouldAutoCheckout(inUtcIso: string, nowMs = Date.now()): boolean {
  const inMs = new Date(inUtcIso).getTime();
  if (!Number.isFinite(inMs)) return false;
  return nowMs - inMs >= AUTO_CHECKOUT_TOTAL_MS;
}

/**
 * Resmi vardiya bitiş saatini (mesaisiz) ISO UTC string olarak hesaplar.
 * - Planlı/varsayılan vardiyada `end_time` varsa o günkü resmi çıkış saatini döndürür
 *   (gece vardiyasında `end_time < start_time` ise ertesi güne sarar).
 * - Esnek/saatsiz vardiyada veya giriş saati zaten resmi çıkış saatini geçmişse
 *   `giriş + 8 saat` (normal mesai, fazla mesaisiz) döndürür.
 */
export function computeOfficialShiftEndUtc(
  inUtcIso: string,
  shift: Pick<StaffShift, 'start_time' | 'end_time'> | null | undefined,
): string {
  const inMs = new Date(inUtcIso).getTime();
  const fallbackIso = new Date(inMs + AUTO_CHECKOUT_SHIFT_HOURS * 60 * 60 * 1000).toISOString();

  if (!shift?.end_time) return fallbackIso;

  const endMin = parseShiftTimeToMinutes(shift.end_time);
  if (endMin === null) return fallbackIso;

  const startMin = parseShiftTimeToMinutes(shift.start_time);
  const isOvernightShift = startMin !== null && endMin < startMin;

  const inParts = toIstanbulParts(inUtcIso);
  const outDate = isOvernightShift ? addDays(inParts.dateStr, 1) : inParts.dateStr;
  const endHHMM = shift.end_time.slice(0, 5);
  const officialDate = new Date(`${outDate}T${endHHMM}:00+03:00`);
  const officialMs = officialDate.getTime();

  if (!Number.isFinite(officialMs) || officialMs <= inMs) {
    return fallbackIso;
  }

  return officialDate.toISOString();
}

import { getStaffSupabase } from './supabase.js';
import { writeAuditLog } from './audit.js';
import {
  getEmploymentPeriodsByEmployee,
  getLeaveDaysByEmployee,
  getStaffSlotConfigs,
  resolveEmployeePeriods,
} from './slotConfig.js';
import {
  addDays,
  computeDateRangeRows,
  resolveEffectiveSlotConfig,
  toIstanbulParts,
} from '../../../src/features/staff/attendanceCalc.js';
import type { AttendanceLogRecord } from '../../../src/features/staff/types.js';

export interface ReconcileLeaveResult {
  checkedEmployees: number;
  checkedDays: number;
  insertedCount: number;
  todayIstanbul: string;
}

/**
 * IDEMPOTENT & KENDİNİ ONARAN İZİNLİ GÜN KAYIT MOTORU:
 * - Yalnızca bugünü değil, son `lookbackDays` (varsayılan 35) günde kesimi geçmiş ama
 *   `staff_leave_days` kaydı olmayan günleri saf `attendanceCalc.ts` ile tespit edip kaydeder.
 * - Tekrar çalışması çift kayıt üretmez (UNIQUE(employee_id, leave_date) + ignoreDuplicates).
 * - Ham giriş/çıkış kayıtlarına (`staff_attendance_logs`) asla dokunmaz.
 */
export async function reconcileStaffLeaveDays(options: {
  lookbackDays?: number;
  nowUtc?: Date;
  actorType?: 'cron' | 'admin' | 'system';
  actorId?: string;
} = {}): Promise<ReconcileLeaveResult> {
  const db = getStaffSupabase();
  const now = options.nowUtc ?? new Date();
  const todayIstanbul = toIstanbulParts(now).dateStr;
  const lookbackDays = Math.max(1, Math.min(60, options.lookbackDays ?? 35));
  const startDate = addDays(todayIstanbul, -(lookbackDays - 1));
  const dates = Array.from({ length: lookbackDays }, (_, i) => addDays(startDate, i));

  const rangeStartUtc = new Date(`${addDays(startDate, -2)}T00:00:00+03:00`).toISOString();

  const [
    configs,
    periodsMap,
    existingLeavesMap,
    { data: employees },
    { data: logs },
  ] = await Promise.all([
    getStaffSlotConfigs(),
    getEmploymentPeriodsByEmployee(),
    getLeaveDaysByEmployee(startDate, todayIstanbul),
    db
      .from('staff_employees')
      .select('id, status, approved_at, created_at')
      .in('status', ['active', 'inactive']),
    db
      .from('staff_attendance_logs')
      .select('id, employee_id, type, at_utc, source')
      .not('employee_id', 'is', null)
      .gte('at_utc', rangeStartUtc)
      .order('at_utc', { ascending: true }),
  ]);

  const logsByEmp = new Map<string, AttendanceLogRecord[]>();
  for (const log of (logs ?? []) as AttendanceLogRecord[]) {
    if (!log.employee_id) continue;
    const arr = logsByEmp.get(log.employee_id) ?? [];
    arr.push(log);
    logsByEmp.set(log.employee_id, arr);
  }

  const toInsert: {
    employee_id: string;
    leave_date: string;
    source: 'auto';
    status: 'active';
    cutoff_used: string;
  }[] = [];

  const empList = (employees ?? []) as {
    id: string;
    status: string;
    approved_at: string | null;
    created_at: string;
  }[];

  for (const emp of empList) {
    const periods = resolveEmployeePeriods(emp, periodsMap);
    if (periods.length === 0) continue;

    const existingLeaves = existingLeavesMap.get(emp.id) ?? [];
    const existingDates = new Set(existingLeaves.map((l) => l.leave_date));

    const rows = computeDateRangeRows(logsByEmp.get(emp.id) ?? [], dates, {
      configs,
      employmentPeriods: periods,
      leaveDays: existingLeaves,
      nowUtc: now,
    });

    for (const row of rows) {
      if (row.status === 'leave' && !existingDates.has(row.dateIstanbul)) {
        const cfg = resolveEffectiveSlotConfig(row.dateIstanbul, configs);
        toInsert.push({
          employee_id: emp.id,
          leave_date: row.dateIstanbul,
          source: 'auto',
          status: 'active',
          cutoff_used: cfg.leave_cutoff_time,
        });
      }
    }
  }

  let insertedCount = 0;
  if (toInsert.length > 0) {
    const { data: inserted, error } = await db
      .from('staff_leave_days')
      .upsert(toInsert, { onConflict: 'employee_id,leave_date', ignoreDuplicates: true })
      .select('id');

    if (!error && Array.isArray(inserted)) {
      insertedCount = inserted.length;
    }
  }

  await writeAuditLog({
    actorType: options.actorType === 'admin' ? 'admin' : 'system',
    actorId: options.actorId || 'leave_reconciler',
    action: 'leave_days_reconciled',
    details: {
      today_istanbul: todayIstanbul,
      lookback_days: lookbackDays,
      checked_employees: empList.length,
      inserted_count: insertedCount,
    },
  });

  return {
    checkedEmployees: empList.length,
    checkedDays: lookbackDays,
    insertedCount,
    todayIstanbul,
  };
}

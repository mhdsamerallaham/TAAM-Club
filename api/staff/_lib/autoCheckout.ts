import { getStaffSupabase } from './supabase.js';
import { writeAuditLog } from './audit.js';
import {
  AUTO_CHECKOUT_TOTAL_MS,
  computeOfficialShiftEndUtc,
  formatIstanbulTime,
  shouldAutoCheckout,
  toIstanbulParts,
} from '../../../src/features/staff/attendanceCalc.js';
import type { StaffShift } from '../../../src/features/staff/types.js';

export interface AutoCheckoutResult {
  closedCount: number;
  closedEmployees: {
    employeeId: string;
    inAtUtc: string;
    autoOutAtUtc: string;
    autoOutIstanbulTime: string;
  }[];
}

/**
 * Giriş (in) yaptıktan sonra 8 saat mesai + 5 saat bekleme (toplam 13 saat) geçmesine rağmen
 * çıkış (out) yapmayan personeller için resmi çıkış saatinden (mesaisiz) otomatik çıkış oluşturur.
 *
 * - `employeeId` verilirse yalnızca o personeli kontrol eder (hızlı, portal & QR okutma anında).
 * - `employeeId` verilmezse tüm aktif personelleri kontrol eder (admin overview & günlük cron).
 */
export async function autoCloseStaleClockIns(employeeId?: string): Promise<AutoCheckoutResult> {
  const db = getStaffSupabase();
  const nowMs = Date.now();
  const cutoffIso = new Date(nowMs - AUTO_CHECKOUT_TOTAL_MS).toISOString();

  // Son 30 günün loglarını kontrol etmek yeterli (eski açık giriş kalmışsa da yakalar)
  const lookbackIso = new Date(nowMs - 30 * 24 * 60 * 60 * 1000).toISOString();

  let logQuery = db
    .from('staff_attendance_logs')
    .select('id, employee_id, type, at_utc')
    .not('employee_id', 'is', null)
    .gte('at_utc', lookbackIso)
    .order('at_utc', { ascending: false });

  if (employeeId) {
    logQuery = logQuery.eq('employee_id', employeeId).limit(5);
  } else {
    logQuery = logQuery.limit(1000);
  }

  const { data: recentLogs, error: logsErr } = await logQuery;
  if (logsErr || !recentLogs || recentLogs.length === 0) {
    return { closedCount: 0, closedEmployees: [] };
  }

  // Her personel için en son kaydı bul
  const latestByEmp = new Map<string, { id: string; employee_id: string; type: string; at_utc: string }>();
  for (const row of recentLogs as { id: string; employee_id: string; type: string; at_utc: string }[]) {
    if (!row.employee_id) continue;
    if (!latestByEmp.has(row.employee_id)) {
      latestByEmp.set(row.employee_id, row);
    }
  }

  // En son kaydı 'in' olan ve 13 saati (8s mesai + 5s bekleme) aşanları filtrele
  const staleIns: { employeeId: string; inAtUtc: string; workDate: string }[] = [];
  for (const [empId, latest] of latestByEmp.entries()) {
    if (latest.type === 'in' && latest.at_utc <= cutoffIso && shouldAutoCheckout(latest.at_utc, nowMs)) {
      staleIns.push({
        employeeId: empId,
        inAtUtc: latest.at_utc,
        workDate: toIstanbulParts(latest.at_utc).dateStr,
      });
    }
  }

  if (staleIns.length === 0) {
    return { closedCount: 0, closedEmployees: [] };
  }

  const targetEmpIds = staleIns.map((s) => s.employeeId);
  const targetDates = Array.from(new Set(staleIns.map((s) => s.workDate)));

  const [{ data: employees }, { data: shifts }, { data: schedules }] = await Promise.all([
    db.from('staff_employees').select('id, shift_id').in('id', targetEmpIds),
    db.from('staff_shifts').select('id, name, start_time, end_time'),
    db
      .from('staff_weekly_schedules')
      .select('employee_id, work_date, shift_id, is_off_day')
      .in('employee_id', targetEmpIds)
      .in('work_date', targetDates),
  ]);

  const shiftMap = new Map<string, Pick<StaffShift, 'id' | 'name' | 'start_time' | 'end_time'>>(
    ((shifts ?? []) as Pick<StaffShift, 'id' | 'name' | 'start_time' | 'end_time'>[]).map((s) => [s.id, s]),
  );
  const empDefaultShiftId = new Map<string, string | null>(
    ((employees ?? []) as { id: string; shift_id: string | null }[]).map((e) => [e.id, e.shift_id]),
  );
  const scheduleMap = new Map<string, { shift_id: string | null; is_off_day: boolean }>();
  for (const sc of (schedules ?? []) as {
    employee_id: string;
    work_date: string;
    shift_id: string | null;
    is_off_day: boolean;
  }[]) {
    scheduleMap.set(`${sc.employee_id}_${sc.work_date}`, {
      shift_id: sc.shift_id,
      is_off_day: sc.is_off_day,
    });
  }

  const closedEmployees: AutoCheckoutResult['closedEmployees'] = [];

  for (const item of staleIns) {
    // Çifte yazımı önlemek için son kez kontrol et (eşzamanlı istek yarış koruması)
    const { data: verifyLatest } = await db
      .from('staff_attendance_logs')
      .select('type, at_utc')
      .eq('employee_id', item.employeeId)
      .order('at_utc', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!verifyLatest || verifyLatest.type !== 'in' || verifyLatest.at_utc !== item.inAtUtc) {
      continue;
    }

    const sched = scheduleMap.get(`${item.employeeId}_${item.workDate}`);
    let effectiveShift: Pick<StaffShift, 'start_time' | 'end_time'> | null = null;
    if (sched) {
      effectiveShift = sched.is_off_day
        ? null
        : sched.shift_id
          ? shiftMap.get(sched.shift_id) ?? null
          : null;
    } else {
      const defId = empDefaultShiftId.get(item.employeeId);
      effectiveShift = defId ? shiftMap.get(defId) ?? null : null;
    }

    const autoOutAtUtc = computeOfficialShiftEndUtc(item.inAtUtc, effectiveShift);
    const autoOutIstanbulTime = formatIstanbulTime(autoOutAtUtc);

    const { error: insErr } = await db.from('staff_attendance_logs').insert({
      employee_id: item.employeeId,
      type: 'out',
      at_utc: autoOutAtUtc,
      source: 'admin_manual',
      edited_by: 'system:auto_checkout',
      edit_reason: `Otomatik çıkış: 8 saat mesai + 5 saat bekleme sonrası resmi çıkış saatinden (${autoOutIstanbulTime}) mesaisiz kapatıldı.`,
    });

    if (!insErr) {
      closedEmployees.push({
        employeeId: item.employeeId,
        inAtUtc: item.inAtUtc,
        autoOutAtUtc,
        autoOutIstanbulTime,
      });

      await writeAuditLog({
        actorType: 'system',
        actorId: 'auto_checkout',
        action: 'auto_checkout',
        targetId: item.employeeId,
        details: {
          in_at_utc: item.inAtUtc,
          auto_out_at_utc: autoOutAtUtc,
          auto_out_istanbul: autoOutIstanbulTime,
          work_date: item.workDate,
        },
      });
    }
  }

  return {
    closedCount: closedEmployees.length,
    closedEmployees,
  };
}

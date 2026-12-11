import { getStaffSupabase } from './supabase.js';
import { writeAuditLog } from './audit.js';
import { getStaffSlotConfigs } from './slotConfig.js';
import {
  AUTO_CHECKOUT_TOTAL_MS,
  computeOfficialSlotEndUtc,
  formatIstanbulTime,
  resolveEffectiveSlotConfig,
  shouldAutoCheckout,
  toIstanbulParts,
} from '../../../src/features/staff/attendanceCalc.js';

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
 * çıkış (out) yapmayan personeller için sayılan giriş saatine göre 8 saatlik resmi çıkış
 * saatinden (mesaisiz) otomatik çıkış oluşturur.
 */
export async function autoCloseStaleClockIns(employeeId?: string): Promise<AutoCheckoutResult> {
  const db = getStaffSupabase();
  const nowMs = Date.now();
  const cutoffIso = new Date(nowMs - AUTO_CHECKOUT_TOTAL_MS).toISOString();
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

  const latestByEmp = new Map<string, { id: string; employee_id: string; type: string; at_utc: string }>();
  for (const row of recentLogs as { id: string; employee_id: string; type: string; at_utc: string }[]) {
    if (!row.employee_id) continue;
    if (!latestByEmp.has(row.employee_id)) {
      latestByEmp.set(row.employee_id, row);
    }
  }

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

  const configs = await getStaffSlotConfigs();
  const closedEmployees: AutoCheckoutResult['closedEmployees'] = [];

  for (const item of staleIns) {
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

    const cfg = resolveEffectiveSlotConfig(item.workDate, configs);
    const autoOutAtUtc = computeOfficialSlotEndUtc(item.inAtUtc, cfg);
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

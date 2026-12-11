import {
  type ApiReq,
  type ApiRes,
  getQueryParam,
  sendBinary,
  sendJson,
} from '../_lib/http.js';
import { verifyAdminRequest } from '../_lib/adminAuth.js';
import { getStaffSupabase } from '../_lib/supabase.js';
import { writeAuditLog } from '../_lib/audit.js';
import { autoCloseStaleClockIns } from '../_lib/autoCheckout.js';
import {
  getEmploymentPeriodsByEmployee,
  getLeaveDaysByEmployee,
  getStaffSlotConfigs,
  resolveEmployeePeriods,
} from '../_lib/slotConfig.js';
import { buildXlsxWorkbook, type CellValue } from '../_lib/xlsxBuilder.js';
import {
  addDays,
  calculateMonthlyAttendance,
  minutesToDecimalHours,
  toIstanbulParts,
} from '../../../src/features/staff/attendanceCalc.js';
import type { AttendanceLogRecord, DailyAttendanceStatus } from '../../../src/features/staff/types.js';

const STATUS_LABELS: Record<DailyAttendanceStatus, string> = {
  worked: 'Çalıştı',
  leave: 'İzinli',
  pending: 'Henüz Giriş Yok',
  missing_out: 'Eksik Kayıt',
  after_cutoff: 'Kesim Sonrası Giriş',
};

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
    return;
  }

  const admin = await verifyAdminRequest(req);
  if (!admin) {
    sendJson(res, 401, {
      error: 'Excel dışa aktarımı için yetkili Supabase admin oturumu gereklidir.',
    });
    return;
  }

  try {
    const db = getStaffSupabase();
    await autoCloseStaleClockIns().catch(() => null);

    const now = new Date();
    const nowParts = toIstanbulParts(now);
    const defaultMonth = nowParts.dateStr.slice(0, 7);
    const rawMonth = getQueryParam(req, 'month') || defaultMonth;
    const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

    const [y, m] = month.split('-').map(Number);
    const monthFirst = `${month}-01`;
    const monthLast = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    const leaveStart = addDays(monthFirst, -7);
    const leaveEnd = addDays(monthLast, 7);
    const rangeStart = new Date(`${addDays(monthFirst, -8)}T00:00:00+03:00`).toISOString();
    const rangeEnd = new Date(`${addDays(monthLast, 3)}T23:59:59+03:00`).toISOString();

    const [
      { data: employees },
      { data: positions },
      { data: logs },
      slotConfigs,
      periodsMap,
      leavesMap,
    ] = await Promise.all([
      db
        .from('staff_employees')
        .select('id, personel_no, full_name, status, position_id, approved_at, created_at')
        .order('personel_no', { ascending: true }),
      db.from('staff_positions').select('id, name'),
      db
        .from('staff_attendance_logs')
        .select('id, employee_id, type, at_utc, source')
        .gte('at_utc', rangeStart)
        .lte('at_utc', rangeEnd)
        .order('at_utc', { ascending: true }),
      getStaffSlotConfigs(),
      getEmploymentPeriodsByEmployee(),
      getLeaveDaysByEmployee(leaveStart, leaveEnd),
    ]);

    const posMap = new Map<string, string>(
      ((positions ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]),
    );

    const logsByEmployee = new Map<string, AttendanceLogRecord[]>();
    const anonymousLogs: AttendanceLogRecord[] = [];
    for (const log of (logs ?? []) as AttendanceLogRecord[]) {
      if (!log.employee_id) {
        anonymousLogs.push(log);
      } else {
        const arr = logsByEmployee.get(log.employee_id) ?? [];
        arr.push(log);
        logsByEmployee.set(log.employee_id, arr);
      }
    }

    const monthlyRows: CellValue[][] = [];
    const dailyRows: CellValue[][] = [];
    const weeklyRows: CellValue[][] = [];

    for (const emp of employees ?? []) {
      const posName = emp.position_id ? posMap.get(emp.position_id) ?? '-' : '-';
      const empLogs = logsByEmployee.get(emp.id) ?? [];
      const periods = resolveEmployeePeriods(emp, periodsMap);
      const empLeaves = leavesMap.get(emp.id) ?? [];

      const summary = calculateMonthlyAttendance(empLogs, {
        month,
        configs: slotConfigs,
        employmentPeriods: periods,
        leaveDays: empLeaves,
        nowUtc: now,
      });

      if (emp.status !== 'active' && summary.dailyRows.length === 0) continue;

      monthlyRows.push([
        emp.personel_no || '-',
        emp.full_name,
        posName,
        summary.daysWorked,
        summary.leaveDays,
        minutesToDecimalHours(summary.totalWorkedMinutes),
        minutesToDecimalHours(summary.regularMinutes),
        minutesToDecimalHours(summary.overtimeMinutes),
        minutesToDecimalHours(summary.missingMinutes),
        summary.lateDays,
        summary.totalLateMinutes,
        summary.missingOutCount,
      ]);

      for (const d of summary.dailyRows) {
        dailyRows.push([
          emp.personel_no || '-',
          emp.full_name,
          posName,
          d.dateIstanbul,
          d.firstInTime || '-',
          d.countedSlot || '-',
          d.lateMinutes,
          d.lastOutTime || (d.isMissingOut ? 'Çıkış yok' : '-'),
          minutesToDecimalHours(d.workedMinutes),
          minutesToDecimalHours(d.overtimeMinutes),
          minutesToDecimalHours(d.missingMinutes),
          STATUS_LABELS[d.status] || d.status,
        ]);
      }

      for (const w of summary.weeklySummaries) {
        weeklyRows.push([
          emp.personel_no || '-',
          emp.full_name,
          posName,
          w.weekStartDate,
          w.weekEndDate,
          minutesToDecimalHours(w.workedMinutes),
          minutesToDecimalHours(w.targetMinutes),
          minutesToDecimalHours(w.overtimeMinutes),
          w.leaveDays,
          w.lateDays,
          w.totalLateMinutes,
          w.missingOutCount,
        ]);
      }
    }

    if (anonymousLogs.length > 0) {
      const anon = calculateMonthlyAttendance(anonymousLogs, {
        month,
        configs: slotConfigs,
        isAnonymous: true,
        nowUtc: now,
      });
      monthlyRows.push([
        '-',
        'Silinmiş personel',
        '-',
        anon.daysWorked,
        0,
        minutesToDecimalHours(anon.totalWorkedMinutes),
        minutesToDecimalHours(anon.regularMinutes),
        minutesToDecimalHours(anon.overtimeMinutes),
        minutesToDecimalHours(anon.missingMinutes),
        anon.lateDays,
        anon.totalLateMinutes,
        anon.missingOutCount,
      ]);
    }

    const xlsxBuffer = buildXlsxWorkbook([
      {
        name: 'Aylık Özet',
        headers: [
          'Personel No',
          'Ad Soyad',
          'Pozisyon',
          'Çalışılan Gün',
          'İzinli Gün',
          'Toplam Net Saat',
          'Normal Saat',
          'Ekstra Mesai (sa)',
          'Eksik Süre (sa)',
          'Geç Kalınan Gün',
          'Toplam Geç Kalma (dk)',
          'Eksik Kayıt',
        ],
        rows: monthlyRows,
      },
      {
        name: 'Günlük Detay',
        headers: [
          'Personel No',
          'Ad Soyad',
          'Pozisyon',
          'Tarih',
          'Gerçek Giriş',
          'Sayılan Giriş Saati',
          'Geç Kalma (dk)',
          'Çıkış',
          'Net Süre (sa)',
          'Ekstra Mesai (sa)',
          'Eksik Süre (sa)',
          'Durum',
        ],
        rows: dailyRows,
      },
      {
        name: 'Haftalık Özet',
        headers: [
          'Personel No',
          'Ad Soyad',
          'Pozisyon',
          'Hafta Başlangıç',
          'Hafta Bitiş',
          'Net Saat',
          'Haftalık Hedef (sa)',
          'Ekstra Mesai (sa)',
          'İzinli Gün',
          'Geç Kalınan Gün',
          'Toplam Geç Kalma (dk)',
          'Eksik Kayıt',
        ],
        rows: weeklyRows,
      },
    ]);

    await writeAuditLog({
      actorType: 'admin',
      actorId: admin.email,
      action: 'excel_exported',
      details: { month, row_count: monthlyRows.length },
    });

    sendBinary(
      res,
      200,
      xlsxBuffer,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      `taam-mesai-${month}.xlsx`,
    );
  } catch (err) {
    console.error('[staff-export] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Excel dosyası oluşturulamadı.' });
  }
}

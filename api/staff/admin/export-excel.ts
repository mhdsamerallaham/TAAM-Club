import {
  type ApiReq,
  type ApiRes,
  getQueryParam,
  sendBinary,
  sendJson,
} from '../_lib/http.js';
import { verifyAdminRequest } from '../_lib/adminAuth.js';
import { getStaffSupabase } from '../_lib/supabase.js';
import { getStaffSettingsMap } from '../_lib/authHelpers.js';
import { writeAuditLog } from '../_lib/audit.js';
import { buildXlsxWorkbook, type CellValue } from '../_lib/xlsxBuilder.js';
import {
  calculateMonthlyAttendance,
  minutesToDecimalHours,
  toIstanbulParts,
} from '../../../src/features/staff/attendanceCalc.js';
import type { AttendanceLogRecord, StaffShift } from '../../../src/features/staff/types.js';

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
    return;
  }

  const admin = await verifyAdminRequest(req);
  if (!admin) {
    sendJson(res, 401, { error: 'Excel dışa aktarımı için yetkili Supabase admin oturumu gereklidir.' });
    return;
  }

  try {
    const nowParts = toIstanbulParts(new Date());
    const defaultMonth = nowParts.dateStr.slice(0, 7);
    const rawMonth = getQueryParam(req, 'month') || defaultMonth;
    const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

    const [y, m] = month.split('-').map(Number);
    const rangeStart = new Date(Date.UTC(y, m - 1, 1 - 8)).toISOString();
    const rangeEnd = new Date(Date.UTC(y, m, 3)).toISOString();

    const db = getStaffSupabase();
    const [
      { data: employees },
      { data: shifts },
      { data: positions },
      { data: logs },
      settings,
    ] = await Promise.all([
      db
        .from('staff_employees')
        .select('id, personel_no, full_name, status, shift_id, position_id')
        .order('personel_no', { ascending: true }),
      db.from('staff_shifts').select('*'),
      db.from('staff_positions').select('id, name'),
      db
        .from('staff_attendance_logs')
        .select('id, employee_id, type, at_utc, source, edited_by, edit_reason')
        .gte('at_utc', rangeStart)
        .lte('at_utc', rangeEnd)
        .order('at_utc', { ascending: true }),
      getStaffSettingsMap(),
    ]);

    const shiftMap = new Map<string, StaffShift>(
      ((shifts ?? []) as StaffShift[]).map((s) => [s.id, s]),
    );
    const posMap = new Map<string, string>(
      ((positions ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]),
    );
    const defaultWeeklyTargetHours = Number(settings.weekly_target_hours || 48);

    const logsByEmp = new Map<string, AttendanceLogRecord[]>();
    const anonLogs: AttendanceLogRecord[] = [];
    for (const log of (logs ?? []) as AttendanceLogRecord[]) {
      if (!log.employee_id) {
        anonLogs.push(log);
      } else {
        const arr = logsByEmp.get(log.employee_id) ?? [];
        arr.push(log);
        logsByEmp.set(log.employee_id, arr);
      }
    }

    const monthlyRows: CellValue[][] = [];
    const dailyRows: CellValue[][] = [];
    const weeklyRows: CellValue[][] = [];

    for (const emp of employees ?? []) {
      const shift = emp.shift_id ? shiftMap.get(emp.shift_id) ?? null : null;
      const posName = emp.position_id ? posMap.get(emp.position_id) ?? '-' : '-';
      const pNo = emp.personel_no ?? '-';
      const summary = calculateMonthlyAttendance(logsByEmp.get(emp.id) ?? [], {
        month,
        shift,
        defaultWeeklyTargetHours,
      });

      monthlyRows.push([
        pNo,
        emp.full_name,
        posName,
        shift?.name ?? '-',
        summary.daysWorked,
        minutesToDecimalHours(summary.totalWorkedMinutes),
        minutesToDecimalHours(summary.regularMinutes),
        minutesToDecimalHours(summary.overtimeMinutes),
        summary.lateDays,
        summary.totalLateMinutes,
        summary.missingOutCount,
      ]);

      for (const d of summary.dailyRows) {
        dailyRows.push([
          pNo,
          emp.full_name,
          posName,
          d.dateIstanbul,
          d.firstInTime ?? '-',
          d.lastOutTime ?? (d.isMissingOut ? 'Çıkış Yok' : '-'),
          minutesToDecimalHours(d.workedMinutes),
          d.lateMinutes,
          d.isOvernight ? 'Evet' : 'Hayır',
          d.isMissingOut ? 'Eksik Çıkış' : 'Tamam',
        ]);
      }

      for (const w of summary.weeklySummaries) {
        weeklyRows.push([
          pNo,
          emp.full_name,
          posName,
          w.weekStartDate,
          w.weekEndDate,
          minutesToDecimalHours(w.targetMinutes),
          minutesToDecimalHours(w.workedMinutes),
          minutesToDecimalHours(w.regularMinutes),
          minutesToDecimalHours(w.overtimeMinutes),
          w.lateDays,
          w.totalLateMinutes,
          w.missingOutCount,
        ]);
      }
    }

    // Silinmiş (anonimleştirilmiş) personel kayıtları: personel_no ve pozisyon TUTULMAZ
    if (anonLogs.length > 0) {
      const anonSummary = calculateMonthlyAttendance(anonLogs, {
        month,
        defaultWeeklyTargetHours,
      });
      monthlyRows.push([
        '',
        'Silinmiş personel',
        '',
        '-',
        anonSummary.daysWorked,
        minutesToDecimalHours(anonSummary.totalWorkedMinutes),
        minutesToDecimalHours(anonSummary.regularMinutes),
        minutesToDecimalHours(anonSummary.overtimeMinutes),
        anonSummary.lateDays,
        anonSummary.totalLateMinutes,
        anonSummary.missingOutCount,
      ]);
      for (const d of anonSummary.dailyRows) {
        dailyRows.push([
          '',
          'Silinmiş personel',
          '',
          d.dateIstanbul,
          d.firstInTime ?? '-',
          d.lastOutTime ?? (d.isMissingOut ? 'Çıkış Yok' : '-'),
          minutesToDecimalHours(d.workedMinutes),
          d.lateMinutes,
          d.isOvernight ? 'Evet' : 'Hayır',
          d.isMissingOut ? 'Eksik Çıkış' : 'Tamam',
        ]);
      }
    }

    const xlsxBuffer = buildXlsxWorkbook([
      {
        name: 'Aylık Özet',
        headers: [
          'Personel No',
          'Ad Soyad',
          'Pozisyon',
          'Vardiya',
          'Çalışılan Gün',
          'Toplam Saat',
          'Normal Mesai (Saat)',
          'Ekstra Mesai (Saat)',
          'Geç Kalma Sayısı',
          'Toplam Geç Kalma (Dk)',
          'Eksik Çıkış',
        ],
        rows: monthlyRows,
        colWidths: [14, 24, 18, 26, 14, 14, 20, 20, 16, 22, 14],
      },
      {
        name: 'Günlük Detay',
        headers: [
          'Personel No',
          'Ad Soyad',
          'Pozisyon',
          'Tarih',
          'Giriş Saati',
          'Çıkış Saati',
          'Çalışılan Süre (Saat)',
          'Geç Kalma (Dk)',
          'Gece Vardiyası',
          'Durum',
        ],
        rows: dailyRows,
        colWidths: [14, 24, 18, 14, 13, 14, 20, 16, 15, 16],
      },
      {
        name: 'Haftalık Özet',
        headers: [
          'Personel No',
          'Ad Soyad',
          'Pozisyon',
          'Hafta Başlangıcı (Pzt)',
          'Hafta Bitişi (Paz)',
          'Haftalık Hedef (Saat)',
          'Toplam Saat',
          'Normal Mesai (Saat)',
          'Ekstra Mesai (Saat)',
          'Geç Kalma Sayısı',
          'Toplam Geç Kalma (Dk)',
          'Eksik Çıkış',
        ],
        rows: weeklyRows,
        colWidths: [14, 24, 18, 22, 18, 20, 14, 20, 20, 16, 22, 14],
      },
    ]);

    await writeAuditLog({
      actorType: 'admin',
      actorId: admin.email,
      action: 'attendance_excel_exported',
      details: { month, employee_count: (employees ?? []).length },
    });

    sendBinary(
      res,
      200,
      xlsxBuffer,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      `taam-mesai-${month}.xlsx`,
    );
  } catch (err) {
    console.error('[staff-excel] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Excel dosyası oluşturulamadı.' });
  }
}

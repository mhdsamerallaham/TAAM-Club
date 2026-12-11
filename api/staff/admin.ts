import { z } from 'zod';
import {
  type ApiReq,
  type ApiRes,
  getQueryParam,
  readJsonBody,
  sendJson,
} from './_lib/http.js';
import { verifyAdminRequest } from './_lib/adminAuth.js';
import { getStaffSupabase } from './_lib/supabase.js';
import { generateTemporaryPassword, hashPassword } from './_lib/crypto.js';
import { writeAuditLog } from './_lib/audit.js';
import {
  getLatestConsentDocuments,
  getStaffSettingsMap,
  invalidateKioskSessionCache,
  invalidateStaffMetaCache,
} from './_lib/authHelpers.js';
import {
  getEmploymentPeriodsByEmployee,
  getLeaveDaysByEmployee,
  getStaffSlotConfigs,
  invalidateSlotConfigCache,
  resolveEmployeePeriods,
  revokeActiveLeaveDay,
} from './_lib/slotConfig.js';
import { reconcileStaffLeaveDays } from './_lib/leaveReconciler.js';
import {
  addDays,
  calculateMonthlyAttendance,
  computeDateRangeRows,
  getWeekdayOfDate,
  parseHHMMToMinutes,
  resolveEffectiveSlotConfig,
  toIstanbulParts,
} from '../../src/features/staff/attendanceCalc.js';
import type { AttendanceLogRecord } from '../../src/features/staff/types.js';

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    sendJson(res, 401, {
      error: 'Yetkili Supabase admin oturumu gerekli. Lütfen info@taamclub.com (veya admin rolü) ile giriş yapın.',
    });
    return;
  }

  const action = getQueryParam(req, 'action');
  const method = (req.method || 'GET').toUpperCase();
  const db = getStaffSupabase();

  try {
    // ── GET ?action=overview&month=YYYY-MM&day=YYYY-MM-DD ───────────────────
    if (method === 'GET' && action === 'overview') {
      const now = new Date();
      const nowParts = toIstanbulParts(now);
      const todayIstanbul = nowParts.dateStr;
      const defaultMonth = todayIstanbul.slice(0, 7);
      const rawMonth = getQueryParam(req, 'month') || defaultMonth;
      const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

      const rawDay = getQueryParam(req, 'day') || todayIstanbul;
      const selectedDay = /^\d{4}-\d{2}-\d{2}$/.test(rawDay) ? rawDay : todayIstanbul;

      const [y, m] = month.split('-').map(Number);
      const monthFirst = `${month}-01`;
      const monthLast = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

      // Seçili gün başka aydaysa onu da kapsayacak tarih aralığı
      const earliestDate = selectedDay < monthFirst ? addDays(selectedDay, -2) : addDays(monthFirst, -8);
      const latestDate = selectedDay > monthLast ? addDays(selectedDay, 2) : addDays(monthLast, 7);
      const rangeStart = new Date(`${earliestDate}T00:00:00+03:00`).toISOString();
      const rangeEnd = new Date(`${latestDate}T23:59:59+03:00`).toISOString();

      const [
        { data: employees },
        { data: positions },
        { data: logs },
        { data: kioskSessions },
        { data: auditLogs },
        settings,
        consentDocs,
        slotConfigs,
        periodsMap,
        leavesMap,
      ] = await Promise.all([
        db
          .from('staff_employees')
          .select(
            'id, personel_no, full_name, phone, email, status, position_id, must_change_password, approved_at, created_at',
          )
          .order('created_at', { ascending: false }),
        db.from('staff_positions').select('*').order('name'),
        db
          .from('staff_attendance_logs')
          .select('id, employee_id, type, at_utc, source, edited_by, edit_reason')
          .gte('at_utc', rangeStart)
          .lte('at_utc', rangeEnd)
          .order('at_utc', { ascending: true }),
        db
          .from('staff_kiosk_sessions')
          .select('id, device_label, created_at, last_seen_at, revoked_at')
          .order('created_at', { ascending: false })
          .limit(15),
        db
          .from('staff_audit_logs')
          .select('id, actor_type, actor_id, action, target_id, created_at')
          .order('created_at', { ascending: false })
          .limit(30),
        getStaffSettingsMap(),
        getLatestConsentDocuments(),
        getStaffSlotConfigs(),
        getEmploymentPeriodsByEmployee(),
        getLeaveDaysByEmployee(earliestDate, latestDate),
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

      // "Bugün / Seçili Gün" paneli listeleri
      const dayConfig = resolveEffectiveSlotConfig(selectedDay, slotConfigs);
      const cutoffMin = parseHHMMToMinutes(dayConfig.leave_cutoff_time) ?? 16 * 60;
      const isPastCutoff =
        selectedDay < todayIstanbul ||
        (selectedDay === todayIstanbul && nowParts.secondsOfDay >= cutoffMin * 60);
      const isClosedDay = (dayConfig.closed_weekdays ?? []).includes(getWeekdayOfDate(selectedDay));

      const checkedIn: {
        employeeId: string;
        personel_no: string | null;
        full_name: string;
        position_name: string | null;
        firstInTime: string | null;
        lastOutTime: string | null;
        countedSlot: string | null;
        lateMinutes: number;
        isOnTime: boolean;
        status: string;
        isAfterCutoff: boolean;
      }[] = [];

      const onLeave: {
        employeeId: string;
        personel_no: string | null;
        full_name: string;
        position_name: string | null;
        leaveSource: 'auto' | 'manual';
      }[] = [];

      const pendingCheckIn: {
        employeeId: string;
        personel_no: string | null;
        full_name: string;
        position_name: string | null;
      }[] = [];

      const employeeAnalytics = (employees ?? []).map((emp) => {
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

        // Seçili gün durumu (aynı saf modülden)
        if (selectedDay <= todayIstanbul) {
          const [dayRow] = computeDateRangeRows(empLogs, [selectedDay], {
            configs: slotConfigs,
            employmentPeriods: periods,
            leaveDays: empLeaves,
            nowUtc: now,
          });
          if (dayRow) {
            const posName = emp.position_id ? posMap.get(emp.position_id) ?? null : null;
            if (dayRow.status === 'leave') {
              onLeave.push({
                employeeId: emp.id,
                personel_no: emp.personel_no,
                full_name: emp.full_name,
                position_name: posName,
                leaveSource: dayRow.leaveSource ?? 'auto',
              });
            } else if (dayRow.status === 'pending') {
              pendingCheckIn.push({
                employeeId: emp.id,
                personel_no: emp.personel_no,
                full_name: emp.full_name,
                position_name: posName,
              });
            } else {
              checkedIn.push({
                employeeId: emp.id,
                personel_no: emp.personel_no,
                full_name: emp.full_name,
                position_name: posName,
                firstInTime: dayRow.firstInTime,
                lastOutTime: dayRow.lastOutTime,
                countedSlot: dayRow.countedSlot,
                lateMinutes: dayRow.lateMinutes,
                isOnTime: dayRow.isOnTime,
                status: dayRow.status,
                isAfterCutoff: dayRow.isAfterCutoff,
              });
            }
          }
        }

        return {
          ...emp,
          position_name: emp.position_id ? posMap.get(emp.position_id) ?? null : null,
          summary,
        };
      });

      const anonymousSummary =
        anonymousLogs.length > 0
          ? calculateMonthlyAttendance(anonymousLogs, {
              month,
              configs: slotConfigs,
              isAnonymous: true,
              nowUtc: now,
            })
          : null;

      // Pozisyona göre özet
      const byPositionMap = new Map<
        string,
        { positionName: string; employeeCount: number; totalWorkedMinutes: number; overtimeMinutes: number }
      >();
      for (const item of employeeAnalytics) {
        if (item.status !== 'active') continue;
        const key = item.position_name || 'Atanmamış';
        const cur = byPositionMap.get(key) ?? {
          positionName: key,
          employeeCount: 0,
          totalWorkedMinutes: 0,
          overtimeMinutes: 0,
        };
        cur.employeeCount += 1;
        cur.totalWorkedMinutes += item.summary.totalWorkedMinutes;
        cur.overtimeMinutes += item.summary.overtimeMinutes;
        byPositionMap.set(key, cur);
      }

      sendJson(res, 200, {
        month,
        todayIstanbul,
        selectedDay,
        dayPanel: {
          date: selectedDay,
          cutoffTime: dayConfig.leave_cutoff_time,
          isPastCutoff,
          isClosedDay,
          checkedIn,
          onLeave,
          pendingCheckIn,
        },
        employees: employeeAnalytics,
        anonymousSummary,
        positionSummary: Array.from(byPositionMap.values()),
        positions: positions ?? [],
        slotConfigs,
        currentSlotConfig: resolveEffectiveSlotConfig(todayIstanbul, slotConfigs),
        kioskSessions: kioskSessions ?? [],
        auditLogs: auditLogs ?? [],
        settings,
        consentDocuments: consentDocs,
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
      return;
    }

    const body = await readJsonBody(req);
    const todayIstanbul = toIstanbulParts(new Date()).dateStr;

    // ── POST ?action=approve (Vardiya ataması YOK; istihdam dönemi açar) ────
    if (action === 'approve') {
      const employeeId = String(body.employeeId || '');
      const positionId = body.positionId ? String(body.positionId) : null;
      if (!employeeId) {
        sendJson(res, 400, { error: 'employeeId gerekli.' });
        return;
      }

      const { data, error } = await db.rpc('staff_approve_employee', {
        p_employee_id: employeeId,
        p_shift_id: null,
        p_position_id: positionId,
      });

      if (error || !Array.isArray(data) || data.length === 0) {
        sendJson(res, 400, { error: 'Personel onaylanamadı.' });
        return;
      }

      // Aktif istihdam dönemini başlat (açık dönem yoksa)
      const { data: openPeriod } = await db
        .from('staff_employment_periods')
        .select('id')
        .eq('employee_id', employeeId)
        .is('active_to', null)
        .maybeSingle();

      if (!openPeriod) {
        await db.from('staff_employment_periods').insert({
          employee_id: employeeId,
          active_from: todayIstanbul,
          active_to: null,
        });
      }

      const approved = data[0] as { employee_id: string; personel_no: string; status: string };
      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'employee_approved',
        targetId: employeeId,
        details: { personel_no: approved.personel_no, position_id: positionId },
      });

      sendJson(res, 200, { ok: true, personelNo: approved.personel_no });
      return;
    }

    // ── POST ?action=update-employee (Durum, pozisyon, e-posta — vardiya YOK)
    if (action === 'update-employee') {
      const schema = z.object({
        employeeId: z.string().uuid(),
        status: z.enum(['pending', 'active', 'inactive']).optional(),
        positionId: z.string().uuid().nullable().optional(),
        email: z.string().trim().email().max(160).optional(),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: parsed.error.issues[0]?.message || 'Geçersiz güncelleme verisi.' });
        return;
      }

      const { data: before } = await db
        .from('staff_employees')
        .select('status, position_id, email, personel_no')
        .eq('id', parsed.data.employeeId)
        .single();

      if (!before) {
        sendJson(res, 404, { error: 'Personel bulunamadı.' });
        return;
      }

      if (parsed.data.status === 'active' && !before.personel_no) {
        await db.rpc('staff_approve_employee', {
          p_employee_id: parsed.data.employeeId,
          p_shift_id: null,
          p_position_id: parsed.data.positionId ?? before.position_id,
        });
      }

      const patch: Record<string, unknown> = {};
      if (parsed.data.status !== undefined) patch.status = parsed.data.status;
      if (parsed.data.positionId !== undefined) patch.position_id = parsed.data.positionId;
      if (parsed.data.email !== undefined) patch.email = parsed.data.email.toLowerCase();

      if (Object.keys(patch).length > 0) {
        await db.from('staff_employees').update(patch).eq('id', parsed.data.employeeId);
      }

      // İstihdam dönemlerini durum değişikliğine göre güncelle
      if (parsed.data.status === 'inactive' && before.status !== 'inactive') {
        await db
          .from('staff_employment_periods')
          .update({ active_to: todayIstanbul })
          .eq('employee_id', parsed.data.employeeId)
          .is('active_to', null);
      } else if (parsed.data.status === 'active' && before.status !== 'active') {
        const { data: openP } = await db
          .from('staff_employment_periods')
          .select('id')
          .eq('employee_id', parsed.data.employeeId)
          .is('active_to', null)
          .maybeSingle();
        if (!openP) {
          await db.from('staff_employment_periods').insert({
            employee_id: parsed.data.employeeId,
            active_from: todayIstanbul,
            active_to: null,
          });
        }
      }

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'employee_updated',
        targetId: parsed.data.employeeId,
        details: { before, after: patch },
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=reset-password ──────────────────────────────────────────
    if (action === 'reset-password') {
      const employeeId = String(body.employeeId || '');
      if (!employeeId) {
        sendJson(res, 400, { error: 'employeeId gerekli.' });
        return;
      }

      const tempPassword = generateTemporaryPassword(10);
      const passwordHash = hashPassword(tempPassword);

      await db
        .from('staff_employees')
        .update({
          password_hash: passwordHash,
          must_change_password: true,
          failed_login_attempts: 0,
          locked_until: null,
        })
        .eq('id', employeeId);

      await db
        .from('staff_sessions')
        .update({ revoked_at: new Date().toISOString() })
        .eq('employee_id', employeeId)
        .is('revoked_at', null);

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'employee_password_reset_by_admin',
        targetId: employeeId,
      });

      sendJson(res, 200, { ok: true, temporaryPassword: tempPassword });
      return;
    }

    // ── POST ?action=positions ───────────────────────────────────────────────
    if (action === 'positions') {
      const mode = String(body.mode || 'create');
      if (mode === 'create') {
        const name = String(body.name || '').trim();
        if (name.length < 2 || name.length > 60) {
          sendJson(res, 400, { error: 'Pozisyon adı 2-60 karakter olmalıdır.' });
          return;
        }
        const { data, error } = await db
          .from('staff_positions')
          .insert({ name, is_active: true })
          .select('*')
          .single();
        if (error) {
          sendJson(res, 409, { error: 'Bu pozisyon adı zaten mevcut.' });
          return;
        }
        await writeAuditLog({
          actorType: 'admin',
          actorId: admin.email,
          action: 'position_created',
          targetId: data.id,
          details: { name },
        });
        sendJson(res, 200, { ok: true, position: data });
        return;
      }

      if (mode === 'update') {
        const id = String(body.id || '');
        const patch: Record<string, unknown> = {};
        if (typeof body.name === 'string' && body.name.trim().length >= 2) patch.name = body.name.trim();
        if (typeof body.is_active === 'boolean') patch.is_active = body.is_active;
        await db.from('staff_positions').update(patch).eq('id', id);
        await writeAuditLog({
          actorType: 'admin',
          actorId: admin.email,
          action: 'position_updated',
          targetId: id,
          details: patch,
        });
        sendJson(res, 200, { ok: true });
        return;
      }
    }

    // ── POST ?action=save-slot-config (Sürümlü sabit giriş saatleri ayarı) ───
    if (action === 'save-slot-config') {
      const schema = z.object({
        effective_from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        entry_slots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1).max(6),
        slot_window_minutes: z.number().int().min(15).max(180),
        daily_standard_hours: z.number().min(1).max(16),
        late_tolerance_minutes: z.number().int().min(0).max(60),
        late_start_mode: z.enum(['actual', 'slot']),
        early_before_first_slot_to_first: z.boolean(),
        leave_cutoff_time: z.string().regex(/^\d{2}:\d{2}$/),
        after_cutoff_checkin_mode: z.enum(['accept_flagged', 'reject']),
        closed_weekdays: z.array(z.number().int().min(0).max(6)).max(7),
        weekly_target_hours: z.number().min(1).max(84),
      });

      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, {
          error: parsed.error.issues[0]?.message || 'Geçersiz giriş saatleri ayarı.',
        });
        return;
      }

      const sortedSlots = Array.from(new Set(parsed.data.entry_slots)).sort();
      const { error } = await db.from('staff_slot_configs').upsert(
        {
          ...parsed.data,
          entry_slots: sortedSlots,
          created_by: admin.email,
        },
        { onConflict: 'effective_from' },
      );

      if (error) {
        sendJson(res, 500, { error: 'Giriş saatleri ayarı kaydedilemedi. 010 migration çalıştırıldı mı?' });
        return;
      }

      invalidateSlotConfigCache();
      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'slot_config_saved',
        targetId: parsed.data.effective_from,
        details: { ...parsed.data, entry_slots: sortedSlots },
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=manual-leave / revoke-leave ─────────────────────────────
    if (action === 'manual-leave') {
      const schema = z.object({
        employeeId: z.string().uuid(),
        leaveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().trim().min(2).max(200).optional(),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Geçersiz izinli gün verisi.' });
        return;
      }

      const configs = await getStaffSlotConfigs();
      const cfg = resolveEffectiveSlotConfig(parsed.data.leaveDate, configs);

      await db.from('staff_leave_days').upsert(
        {
          employee_id: parsed.data.employeeId,
          leave_date: parsed.data.leaveDate,
          recorded_at: new Date().toISOString(),
          source: 'manual',
          status: 'active',
          revoked_at: null,
          revoked_reason: null,
          cutoff_used: cfg.leave_cutoff_time,
        },
        { onConflict: 'employee_id,leave_date' },
      );

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'leave_day_manual_set',
        targetId: parsed.data.employeeId,
        details: { leave_date: parsed.data.leaveDate, reason: parsed.data.reason || 'manuel' },
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    if (action === 'revoke-leave') {
      const schema = z.object({
        employeeId: z.string().uuid(),
        leaveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        reason: z.string().trim().min(2).max(200).optional(),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Geçersiz izin iptal verisi.' });
        return;
      }

      const configs = await getStaffSlotConfigs();
      const cfg = resolveEffectiveSlotConfig(parsed.data.leaveDate, configs);

      await db.from('staff_leave_days').upsert(
        {
          employee_id: parsed.data.employeeId,
          leave_date: parsed.data.leaveDate,
          recorded_at: new Date().toISOString(),
          source: 'manual',
          status: 'revoked',
          revoked_at: new Date().toISOString(),
          revoked_reason: 'yönetici_iptali',
          cutoff_used: cfg.leave_cutoff_time,
        },
        { onConflict: 'employee_id,leave_date' },
      );

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'leave_day_revoked',
        targetId: parsed.data.employeeId,
        details: { leave_date: parsed.data.leaveDate, reason: parsed.data.reason || 'yönetici_iptali' },
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    if (action === 'reconcile-leaves') {
      const result = await reconcileStaffLeaveDays({
        lookbackDays: 35,
        actorType: 'admin',
        actorId: admin.email,
      });
      sendJson(res, 200, { ok: true, result });
      return;
    }

    // ── POST ?action=manual-attendance (Eksik kayıt düzeltme + izinli iptali)
    if (action === 'manual-attendance') {
      const schema = z.object({
        mode: z.enum(['add', 'edit']),
        logId: z.string().uuid().optional(),
        employeeId: z.string().uuid(),
        type: z.enum(['in', 'out']),
        atUtc: z.string().datetime(),
        reason: z.string().trim().min(3, 'Düzeltme nedeni zorunludur.').max(300),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: parsed.error.issues[0]?.message || 'Geçersiz düzeltme verisi.' });
        return;
      }

      const workDate = toIstanbulParts(parsed.data.atUtc).dateStr;

      if (parsed.data.mode === 'add') {
        const { data: created, error } = await db
          .from('staff_attendance_logs')
          .insert({
            employee_id: parsed.data.employeeId,
            type: parsed.data.type,
            at_utc: parsed.data.atUtc,
            source: 'admin_manual',
            edited_by: admin.email,
            edit_reason: parsed.data.reason,
          })
          .select('id')
          .single();

        if (error) {
          sendJson(res, 500, { error: 'Manuel kayıt eklenemedi.' });
          return;
        }

        // O gün için aktif izinli kaydı varsa silmeden revoked yap
        if (parsed.data.type === 'in') {
          await revokeActiveLeaveDay(parsed.data.employeeId, workDate, 'yönetici_düzeltmesi').catch(
            () => null,
          );
        }

        await writeAuditLog({
          actorType: 'admin',
          actorId: admin.email,
          action: 'attendance_manual_added',
          targetId: created.id,
          details: parsed.data,
        });
        sendJson(res, 200, { ok: true, id: created.id });
        return;
      }

      if (!parsed.data.logId) {
        sendJson(res, 400, { error: 'logId gerekli.' });
        return;
      }
      const { data: before } = await db
        .from('staff_attendance_logs')
        .select('type, at_utc, source')
        .eq('id', parsed.data.logId)
        .single();

      await db
        .from('staff_attendance_logs')
        .update({
          type: parsed.data.type,
          at_utc: parsed.data.atUtc,
          edited_by: admin.email,
          edit_reason: parsed.data.reason,
          updated_at: new Date().toISOString(),
        })
        .eq('id', parsed.data.logId);

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'attendance_manual_edited',
        targetId: parsed.data.logId,
        details: { before, after: parsed.data },
      });
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=settings ────────────────────────────────────────────────
    if (action === 'settings') {
      const allowedKeys = [
        'qr_ttl_seconds',
        'kiosk_mask_surname',
        'geofence_enabled',
        'geofence_lat',
        'geofence_lng',
        'geofence_radius_m',
      ];
      const updates: { key: string; value: string; updated_at: string }[] = [];
      for (const k of allowedKeys) {
        if (body[k] !== undefined) {
          updates.push({ key: k, value: String(body[k]), updated_at: new Date().toISOString() });
        }
      }
      if (updates.length === 0) {
        sendJson(res, 400, { error: 'Güncellenecek ayar bulunamadı.' });
        return;
      }

      await db.from('staff_settings').upsert(updates, { onConflict: 'key' });
      invalidateStaffMetaCache();
      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'settings_updated',
        details: Object.fromEntries(updates.map((u) => [u.key, u.value])),
      });
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=consents ────────────────────────────────────────────────
    if (action === 'consents') {
      const schema = z.object({
        document_type: z.enum(['kvkk_aydinlatma', 'personel_sozlesme']),
        version: z.string().trim().min(1).max(30),
        title: z.string().trim().min(3).max(200),
        content: z.string().trim().min(20).max(20000),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Geçersiz doküman verisi.' });
        return;
      }

      const { error } = await db.from('staff_consent_documents').insert({
        document_type: parsed.data.document_type,
        version: parsed.data.version,
        title: parsed.data.title,
        content: parsed.data.content,
        published_at: new Date().toISOString(),
      });
      if (error) {
        sendJson(res, 409, {
          error: 'Bu sürüm numarası zaten mevcut. Yeni bir sürüm numarası girin (örn. 1.1).',
        });
        return;
      }
      invalidateStaffMetaCache();

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'consent_document_published',
        details: { document_type: parsed.data.document_type, version: parsed.data.version },
      });
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=revoke-kiosk ────────────────────────────────────────────
    if (action === 'revoke-kiosk') {
      const sessionId = String(body.sessionId || '');
      if (!sessionId) {
        sendJson(res, 400, { error: 'sessionId gerekli.' });
        return;
      }
      await db
        .from('staff_kiosk_sessions')
        .update({ revoked_at: new Date().toISOString() })
        .eq('id', sessionId);
      invalidateKioskSessionCache();

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'kiosk_session_revoked',
        targetId: sessionId,
      });
      sendJson(res, 200, { ok: true });
      return;
    }

    sendJson(res, 404, { error: 'Geçersiz admin işlemi.' });
  } catch (err) {
    console.error('[staff-admin] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Sunucu hatası oluştu.' });
  }
}

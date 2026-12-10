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
  addDays,
  calculateMonthlyAttendance,
  getMondayOfWeek,
  toIstanbulParts,
} from '../../src/features/staff/attendanceCalc.js';
import type { AttendanceLogRecord, StaffShift } from '../../src/features/staff/types.js';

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
    // ── GET ?action=overview&month=YYYY-MM ───────────────────────────────────
    if (method === 'GET' && action === 'overview') {
      const nowParts = toIstanbulParts(new Date());
      const defaultMonth = nowParts.dateStr.slice(0, 7);
      const rawMonth = getQueryParam(req, 'month') || defaultMonth;
      const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

      const [y, m] = month.split('-').map(Number);
      const rangeStart = new Date(Date.UTC(y, m - 1, 1 - 8)).toISOString();
      const rangeEnd = new Date(Date.UTC(y, m, 3)).toISOString();

      const [
        { data: employees },
        { data: shifts },
        { data: positions },
        { data: logs },
        { data: weeklySchedules },
        { data: kioskSessions },
        { data: auditLogs },
        settings,
        consentDocs,
      ] = await Promise.all([
        db
          .from('staff_employees')
          .select(
            'id, personel_no, full_name, phone, email, status, shift_id, position_id, must_change_password, approved_at, created_at',
          )
          .order('created_at', { ascending: false }),
        db.from('staff_shifts').select('*').order('is_default', { ascending: false }).order('name'),
        db.from('staff_positions').select('*').order('name'),
        db
          .from('staff_attendance_logs')
          .select('id, employee_id, type, at_utc, source, edited_by, edit_reason')
          .gte('at_utc', rangeStart)
          .lte('at_utc', rangeEnd)
          .order('at_utc', { ascending: true }),
        db
          .from('staff_weekly_schedules')
          .select('employee_id, work_date, shift_id, is_off_day')
          .gte('work_date', rangeStart.slice(0, 10))
          .lte('work_date', rangeEnd.slice(0, 10)),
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
      ]);

      const shiftMap = new Map<string, StaffShift>(
        ((shifts ?? []) as StaffShift[]).map((s) => [s.id, s]),
      );
      const posMap = new Map<string, string>(
        ((positions ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]),
      );
      const defaultWeeklyTargetHours = Number(settings.weekly_target_hours || 48);

      const schedulesByEmp = new Map<string, Record<string, StaffShift | null>>();
      for (const sc of (weeklySchedules ?? []) as {
        employee_id: string;
        work_date: string;
        shift_id: string | null;
        is_off_day: boolean;
      }[]) {
        const rec = schedulesByEmp.get(sc.employee_id) ?? {};
        rec[sc.work_date] = sc.is_off_day
          ? null
          : sc.shift_id
            ? shiftMap.get(sc.shift_id) ?? null
            : null;
        schedulesByEmp.set(sc.employee_id, rec);
      }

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

      const employeeAnalytics = (employees ?? []).map((emp) => {
        const shift = emp.shift_id ? shiftMap.get(emp.shift_id) ?? null : null;
        const empLogs = logsByEmployee.get(emp.id) ?? [];
        const summary = calculateMonthlyAttendance(empLogs, {
          month,
          shift,
          dailyShiftByDate: schedulesByEmp.get(emp.id),
          defaultWeeklyTargetHours,
        });
        return {
          ...emp,
          position_name: emp.position_id ? posMap.get(emp.position_id) ?? null : null,
          shift,
          summary,
        };
      });

      const anonymousSummary =
        anonymousLogs.length > 0
          ? calculateMonthlyAttendance(anonymousLogs, { month, defaultWeeklyTargetHours })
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
        employees: employeeAnalytics,
        anonymousSummary,
        positionSummary: Array.from(byPositionMap.values()),
        shifts: shifts ?? [],
        positions: positions ?? [],
        kioskSessions: kioskSessions ?? [],
        auditLogs: auditLogs ?? [],
        settings,
        consentDocuments: consentDocs,
      });
      return;
    }

    // ── GET ?action=weekly-schedule&weekStart=YYYY-MM-DD ────────────────────
    if (method === 'GET' && action === 'weekly-schedule') {
      const todayIstanbul = toIstanbulParts(new Date()).dateStr;
      const nextWeekMonday = addDays(getMondayOfWeek(todayIstanbul), 7);
      const rawWeek = getQueryParam(req, 'weekStart') || nextWeekMonday;
      const weekStart = /^\d{4}-\d{2}-\d{2}$/.test(rawWeek)
        ? getMondayOfWeek(rawWeek)
        : nextWeekMonday;
      const weekEnd = addDays(weekStart, 6);

      const [{ data: entries, error: scErr }, { data: allWeeks }] = await Promise.all([
        db
          .from('staff_weekly_schedules')
          .select('id, week_start_date, employee_id, work_date, shift_id, is_off_day, note')
          .eq('week_start_date', weekStart)
          .order('work_date', { ascending: true }),
        db
          .from('staff_weekly_schedules')
          .select('week_start_date')
          .order('week_start_date', { ascending: false })
          .limit(200),
      ]);

      if (scErr) {
        sendJson(res, 500, {
          error: 'Haftalık şift tablosu bulunamadı. Lütfen 008_staff_weekly_schedules.sql migration dosyasını çalıştırın.',
        });
        return;
      }

      const savedWeeks = Array.from(
        new Set(((allWeeks ?? []) as { week_start_date: string }[]).map((w) => w.week_start_date)),
      ).sort((a, b) => b.localeCompare(a));

      sendJson(res, 200, {
        weekStart,
        weekEnd,
        days: Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
        entries: entries ?? [],
        savedWeeks,
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
      return;
    }

    const body = await readJsonBody(req);

    // ── POST ?action=approve (Personeli onayla -> otomatik değişmez P-0001 üret) ─
    if (action === 'approve') {
      const employeeId = String(body.employeeId || '');
      const shiftId = body.shiftId ? String(body.shiftId) : null;
      const positionId = body.positionId ? String(body.positionId) : null;
      if (!employeeId) {
        sendJson(res, 400, { error: 'employeeId gerekli.' });
        return;
      }

      const { data, error } = await db.rpc('staff_approve_employee', {
        p_employee_id: employeeId,
        p_shift_id: shiftId,
        p_position_id: positionId,
      });

      if (error || !Array.isArray(data) || data.length === 0) {
        sendJson(res, 400, { error: 'Personel onaylanamadı.' });
        return;
      }

      const approved = data[0] as { employee_id: string; personel_no: string; status: string };
      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'employee_approved',
        targetId: employeeId,
        details: { personel_no: approved.personel_no, shift_id: shiftId, position_id: positionId },
      });

      sendJson(res, 200, { ok: true, personelNo: approved.personel_no });
      return;
    }

    // ── POST ?action=update-employee (Durum, vardiya, pozisyon, e-posta düzelt) ─
    if (action === 'update-employee') {
      const schema = z.object({
        employeeId: z.string().uuid(),
        status: z.enum(['pending', 'active', 'inactive']).optional(),
        shiftId: z.string().uuid().nullable().optional(),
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
        .select('status, shift_id, position_id, email, personel_no')
        .eq('id', parsed.data.employeeId)
        .single();

      if (!before) {
        sendJson(res, 404, { error: 'Personel bulunamadı.' });
        return;
      }

      // Eğer pending -> active yapılıyorsa ve personel_no yoksa approve RPC'sini çağır
      if (parsed.data.status === 'active' && !before.personel_no) {
        await db.rpc('staff_approve_employee', {
          p_employee_id: parsed.data.employeeId,
          p_shift_id: parsed.data.shiftId ?? before.shift_id,
          p_position_id: parsed.data.positionId ?? before.position_id,
        });
      }

      const patch: Record<string, unknown> = {};
      if (parsed.data.status !== undefined) patch.status = parsed.data.status;
      if (parsed.data.shiftId !== undefined) patch.shift_id = parsed.data.shiftId;
      if (parsed.data.positionId !== undefined) patch.position_id = parsed.data.positionId;
      if (parsed.data.email !== undefined) patch.email = parsed.data.email.toLowerCase();

      if (Object.keys(patch).length > 0) {
        const { error } = await db
          .from('staff_employees')
          .update(patch)
          .eq('id', parsed.data.employeeId);
        if (error) {
          sendJson(res, 400, { error: 'Güncelleme başarısız (e-posta başka hesapta kayıtlı olabilir).' });
          return;
        }
      }

      // Pasife alındıysa tüm aktif oturumlarını anında iptal et
      if (parsed.data.status === 'inactive') {
        await db
          .from('staff_sessions')
          .update({ revoked_at: new Date().toISOString() })
          .eq('employee_id', parsed.data.employeeId)
          .is('revoked_at', null);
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

    // ── POST ?action=reset-password (Yönetici yedeği: geçici şifre üret, 1 kez göster) ─
    if (action === 'reset-password') {
      const employeeId = String(body.employeeId || '');
      if (!employeeId) {
        sendJson(res, 400, { error: 'employeeId gerekli.' });
        return;
      }

      const tempPassword = generateTemporaryPassword();
      const nowIso = new Date().toISOString();

      const { error } = await db
        .from('staff_employees')
        .update({
          password_hash: hashPassword(tempPassword),
          must_change_password: true,
          failed_login_attempts: 0,
          locked_until: null,
        })
        .eq('id', employeeId);

      if (error) {
        sendJson(res, 400, { error: 'Şifre sıfırlanamadı.' });
        return;
      }

      // Tüm eski oturumları iptal et
      await db
        .from('staff_sessions')
        .update({ revoked_at: nowIso })
        .eq('employee_id', employeeId)
        .is('revoked_at', null);

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'employee_password_reset_by_admin',
        targetId: employeeId,
        details: { must_change_password: true },
      });

      sendJson(res, 200, { ok: true, temporaryPassword: tempPassword });
      return;
    }

    // ── POST ?action=positions (Pozisyon ekle / düzenle / pasife al) ─────────
    if (action === 'positions') {
      const schema = z.object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(2).max(80),
        is_active: z.boolean().default(true),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Geçersiz pozisyon verisi.' });
        return;
      }

      if (parsed.data.id) {
        await db
          .from('staff_positions')
          .update({ name: parsed.data.name, is_active: parsed.data.is_active, updated_at: new Date().toISOString() })
          .eq('id', parsed.data.id);
      } else {
        await db.from('staff_positions').insert({ name: parsed.data.name, is_active: parsed.data.is_active });
      }

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: parsed.data.id ? 'position_updated' : 'position_created',
        targetId: parsed.data.id ?? null,
        details: { name: parsed.data.name, is_active: parsed.data.is_active },
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=shifts (Vardiya ekle / düzenle — start/end opsiyonel) ───
    if (action === 'shifts') {
      const schema = z.object({
        id: z.string().uuid().optional(),
        name: z.string().trim().min(2).max(100),
        start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional(),
        end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/).nullable().optional(),
        late_tolerance_min: z.number().int().min(0).max(120),
        weekly_target_hours: z.number().min(1).max(80),
        weekly_off_day: z.number().int().min(0).max(6),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: parsed.error.issues[0]?.message || 'Geçersiz vardiya verisi.' });
        return;
      }

      const payload = {
        name: parsed.data.name,
        start_time: parsed.data.start_time || null,
        end_time: parsed.data.end_time || null,
        late_tolerance_min: parsed.data.late_tolerance_min,
        weekly_target_hours: parsed.data.weekly_target_hours,
        weekly_off_day: parsed.data.weekly_off_day,
        updated_at: new Date().toISOString(),
      };

      if (parsed.data.id) {
        await db.from('staff_shifts').update(payload).eq('id', parsed.data.id);
      } else {
        await db.from('staff_shifts').insert(payload);
      }

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: parsed.data.id ? 'shift_updated' : 'shift_created',
        targetId: parsed.data.id ?? null,
        details: payload,
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=manual-attendance (Manuel mesai düzeltme/ekleme + audit) ─
    if (action === 'manual-attendance') {
      const schema = z.object({
        mode: z.enum(['add', 'update']),
        logId: z.string().uuid().optional(),
        employeeId: z.string().uuid().optional(),
        type: z.enum(['in', 'out']),
        atUtc: z.string().datetime(),
        reason: z.string().trim().min(3, 'Düzeltme nedeni en az 3 karakter olmalıdır.').max(300),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: parsed.error.issues[0]?.message || 'Geçersiz düzeltme verisi.' });
        return;
      }

      if (parsed.data.mode === 'add') {
        if (!parsed.data.employeeId) {
          sendJson(res, 400, { error: 'employeeId gerekli.' });
          return;
        }
        const { data: inserted } = await db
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

        await writeAuditLog({
          actorType: 'admin',
          actorId: admin.email,
          action: 'attendance_manual_added',
          targetId: inserted?.id ?? parsed.data.employeeId,
          details: {
            employee_id: parsed.data.employeeId,
            new_value: { type: parsed.data.type, at_utc: parsed.data.atUtc },
            reason: parsed.data.reason,
          },
        });
        sendJson(res, 200, { ok: true });
        return;
      }

      if (!parsed.data.logId) {
        sendJson(res, 400, { error: 'logId gerekli.' });
        return;
      }
      const { data: oldLog } = await db
        .from('staff_attendance_logs')
        .select('id, employee_id, type, at_utc')
        .eq('id', parsed.data.logId)
        .single();

      if (!oldLog) {
        sendJson(res, 404, { error: 'Mesai kaydı bulunamadı.' });
        return;
      }

      await db
        .from('staff_attendance_logs')
        .update({
          type: parsed.data.type,
          at_utc: parsed.data.atUtc,
          source: 'admin_manual',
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
        details: {
          employee_id: oldLog.employee_id,
          old_value: { type: oldLog.type, at_utc: oldLog.at_utc },
          new_value: { type: parsed.data.type, at_utc: parsed.data.atUtc },
          reason: parsed.data.reason,
        },
      });
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=settings (kiosk_mask_surname, weekly_target_hours, geofence, qr_ttl) ─
    if (action === 'settings') {
      const allowedKeys = new Set([
        'weekly_target_hours',
        'kiosk_mask_surname',
        'geofence_enabled',
        'geofence_lat',
        'geofence_lng',
        'geofence_radius_m',
        'qr_ttl_seconds',
      ]);
      const updates: { key: string; value: string; updated_at: string }[] = [];
      const nowIso = new Date().toISOString();

      for (const [k, v] of Object.entries(body)) {
        if (allowedKeys.has(k)) {
          updates.push({ key: k, value: String(v), updated_at: nowIso });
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

    // ── POST ?action=consents (Yeni KVKK/Sözleşme sürümü yayınla) ───────────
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
        sendJson(res, 409, { error: 'Bu sürüm numarası zaten mevcut. Yeni bir sürüm numarası girin (örn. 1.1).' });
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

    // ── POST ?action=save-weekly-schedule (Haftalık 7 günlük şifti kaydet) ──
    if (action === 'save-weekly-schedule') {
      const schema = z.object({
        weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        entries: z.array(
          z.object({
            employeeId: z.string().uuid(),
            workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            shiftId: z.string().uuid().nullable(),
            isOffDay: z.boolean(),
            note: z.string().max(120).optional(),
          }),
        ),
      });

      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Geçersiz haftalık şift verisi.' });
        return;
      }

      const weekStart = getMondayOfWeek(parsed.data.weekStart);
      const nowIso = new Date().toISOString();
      const rows = parsed.data.entries.map((e) => ({
        week_start_date: weekStart,
        employee_id: e.employeeId,
        work_date: e.workDate,
        shift_id: e.isOffDay ? null : e.shiftId,
        is_off_day: e.isOffDay,
        note: e.note?.trim() || null,
        created_by: admin.email,
        updated_at: nowIso,
      }));

      if (rows.length > 0) {
        const { error: upErr } = await db
          .from('staff_weekly_schedules')
          .upsert(rows, { onConflict: 'employee_id,work_date' });
        if (upErr) {
          sendJson(res, 500, { error: 'Haftalık şift kaydedilemedi. 008 migration çalıştırıldı mı?' });
          return;
        }
      }

      await writeAuditLog({
        actorType: 'admin',
        actorId: admin.email,
        action: 'weekly_schedule_saved',
        targetId: weekStart,
        details: { week_start: weekStart, cell_count: rows.length },
      });

      sendJson(res, 200, { ok: true, weekStart, savedCount: rows.length });
      return;
    }

    // ── POST ?action=revoke-kiosk (Kiosk oturumunu sonlandır) ────────────────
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

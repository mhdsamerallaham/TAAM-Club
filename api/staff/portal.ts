import {
  type ApiReq,
  type ApiRes,
  getClientIp,
  getQueryParam,
  getUserAgent,
  readJsonBody,
  sendJson,
} from './_lib/http.js';
import { verifyCsrf } from './_lib/cookies.js';
import {
  getAuthenticatedEmployee,
  getLatestConsentDocuments,
  getStaffSettingsMap,
} from './_lib/authHelpers.js';
import { getStaffSupabase } from './_lib/supabase.js';
import { formatKioskDisplayName, sha256Hex } from './_lib/crypto.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { autoCloseStaleClockIns } from './_lib/autoCheckout.js';
import {
  getEmploymentPeriodsByEmployee,
  getLeaveDaysByEmployee,
  getStaffSlotConfigs,
  resolveEmployeePeriods,
  revokeActiveLeaveDay,
} from './_lib/slotConfig.js';
import {
  addDays,
  assignEntrySlot,
  AUTO_CHECKOUT_GRACE_HOURS,
  AUTO_CHECKOUT_SHIFT_HOURS,
  calculateMonthlyAttendance,
  computeOfficialSlotEndUtc,
  formatIstanbulTime,
  isAfterLeaveCutoff,
  resolveEffectiveSlotConfig,
  shouldAutoCheckout,
  toIstanbulParts,
} from '../../src/features/staff/attendanceCalc.js';
import type { AttendanceLogRecord } from '../../src/features/staff/types.js';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseQrToken(rawQr: string): { token: string; actionType?: 'in' | 'out' } | null {
  const trimmed = rawQr.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsedUrl = new URL(trimmed);
      const qt = parsedUrl.searchParams.get('qt')?.trim() || '';
      const qa = parsedUrl.searchParams.get('qa')?.trim() || '';
      if (qt.length >= 16) {
        return {
          token: qt,
          actionType: qa === 'in' || qa === 'out' ? qa : undefined,
        };
      }
    } catch {
      // fall through
    }
  }

  try {
    const parsed = JSON.parse(trimmed) as { t?: string; a?: string };
    if (typeof parsed.t === 'string' && parsed.t.length >= 16) {
      return {
        token: parsed.t,
        actionType: parsed.a === 'in' || parsed.a === 'out' ? parsed.a : undefined,
      };
    }
  } catch {
    if (/^[A-Za-z0-9_-]{16,128}$/.test(trimmed)) {
      return { token: trimmed };
    }
  }
  return null;
}

const ERROR_MESSAGES: Record<string, string> = {
  TOKEN_INVALID: 'Geçersiz QR kodu. Lütfen işletme ekranından yeni QR oluşturun.',
  TOKEN_ALREADY_USED: 'Bu QR kodu daha önce kullanılmış. Yeni QR oluşturun.',
  TOKEN_EXPIRED: 'QR kodunun süresi dolmuş. Lütfen ekrandaki yeni QR kodunu okutun.',
  EMPLOYEE_NOT_FOUND: 'Personel hesabı bulunamadı.',
  EMPLOYEE_NOT_ACTIVE: 'Hesabınız henüz yönetici tarafından onaylanmamış veya pasif durumda.',
  ALREADY_CLOCKED_IN: 'Zaten açık bir giriş kaydınız bulunuyor. Önce çıkış yapmalısınız.',
  NOT_CLOCKED_IN: 'Açık bir giriş kaydınız bulunmuyor. Çıkış yapabilmek için önce giriş yapmalısınız.',
};

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const action = getQueryParam(req, 'action');
  const method = (req.method || 'GET').toUpperCase();
  const ip = getClientIp(req);
  const ua = getUserAgent(req);

  try {
    const auth = await getAuthenticatedEmployee(req);
    if (!auth) {
      sendJson(res, 401, { error: 'Oturum gerekli.' });
      return;
    }

    const db = getStaffSupabase();

    // ── GET ?action=summary&month=YYYY-MM ────────────────────────────────────
    if (method === 'GET' && action === 'summary') {
      const now = new Date();
      const nowParts = toIstanbulParts(now);
      const todayIstanbul = nowParts.dateStr;

      const defaultMonth = todayIstanbul.slice(0, 7);
      const rawMonth = getQueryParam(req, 'month') || defaultMonth;
      const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

      const [y, m] = month.split('-').map(Number);
      const rangeStart = new Date(Date.UTC(y, m - 1, 1 - 8)).toISOString();
      const rangeEnd = new Date(Date.UTC(y, m, 3)).toISOString();
      const leaveStartDate = addDays(`${month}-01`, -7);
      const leaveEndDate = addDays(new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10), 7);

      let [logsRes, latestLogRes, configs, periodsMap, leavesMap, settings] = await Promise.all([
        db
          .from('staff_attendance_logs')
          .select('id, employee_id, type, at_utc, source, edited_by, edit_reason')
          .eq('employee_id', auth.employee.id)
          .gte('at_utc', rangeStart)
          .lte('at_utc', rangeEnd)
          .order('at_utc', { ascending: true }),
        db
          .from('staff_attendance_logs')
          .select('type, at_utc')
          .eq('employee_id', auth.employee.id)
          .order('at_utc', { ascending: false })
          .limit(1)
          .maybeSingle(),
        getStaffSlotConfigs(),
        getEmploymentPeriodsByEmployee(auth.employee.id),
        getLeaveDaysByEmployee(leaveStartDate, leaveEndDate, auth.employee.id),
        getStaffSettingsMap(),
      ]);

      if (latestLogRes.data?.type === 'in' && shouldAutoCheckout(latestLogRes.data.at_utc)) {
        const closed = await autoCloseStaleClockIns(auth.employee.id).catch(() => null);
        if (closed && closed.closedCount > 0) {
          [logsRes, latestLogRes] = await Promise.all([
            db
              .from('staff_attendance_logs')
              .select('id, employee_id, type, at_utc, source, edited_by, edit_reason')
              .eq('employee_id', auth.employee.id)
              .gte('at_utc', rangeStart)
              .lte('at_utc', rangeEnd)
              .order('at_utc', { ascending: true }),
            db
              .from('staff_attendance_logs')
              .select('type, at_utc')
              .eq('employee_id', auth.employee.id)
              .order('at_utc', { ascending: false })
              .limit(1)
              .maybeSingle(),
          ]);
        }
      }

      const logs = (logsRes.data ?? []) as AttendanceLogRecord[];
      const latestLog = latestLogRes.data;
      const employmentPeriods = resolveEmployeePeriods(auth.employee, periodsMap);
      const leaveDays = leavesMap.get(auth.employee.id) ?? [];

      const summary = calculateMonthlyAttendance(logs, {
        month,
        configs,
        employmentPeriods,
        leaveDays,
        nowUtc: now,
      });

      const isClockedIn = latestLog?.type === 'in';
      const activeClockInIso = isClockedIn ? latestLog.at_utc : null;
      const todayConfig = resolveEffectiveSlotConfig(todayIstanbul, configs);
      const todayRow = summary.dailyRows.find((r) => r.dateIstanbul === todayIstanbul) ?? null;

      const activeSlot = activeClockInIso
        ? assignEntrySlot(
            activeClockInIso,
            resolveEffectiveSlotConfig(toIstanbulParts(activeClockInIso).dateStr, configs),
          )
        : null;

      const officialEndUtc = activeClockInIso
        ? computeOfficialSlotEndUtc(
            activeClockInIso,
            resolveEffectiveSlotConfig(toIstanbulParts(activeClockInIso).dateStr, configs),
          )
        : null;

      sendJson(res, 200, {
        month,
        summary,
        isClockedIn,
        activeClockInIso,
        lastActionAt: latestLog?.at_utc ?? null,
        lastActionTime: latestLog?.at_utc ? formatIstanbulTime(latestLog.at_utc) : null,
        geofenceEnabled: settings.geofence_enabled === 'true',
        today: {
          dateIstanbul: todayIstanbul,
          status: todayRow?.status ?? 'pending',
          countedSlot: todayRow?.countedSlot ?? activeSlot?.slot ?? null,
          countStartTime: todayRow?.countStartTime ?? activeSlot?.countStartTime ?? null,
          firstInTime:
            todayRow?.firstInTime ??
            (isClockedIn && activeClockInIso ? formatIstanbulTime(activeClockInIso) : null),
          lastOutTime: todayRow?.lastOutTime ?? null,
          workedMinutes: todayRow?.workedMinutes ?? 0,
          overtimeMinutes: todayRow?.overtimeMinutes ?? 0,
          missingMinutes: todayRow?.missingMinutes ?? 0,
          lateMinutes: todayRow?.lateMinutes ?? activeSlot?.lateMinutes ?? 0,
          isOnTime: todayRow?.isOnTime ?? activeSlot?.isOnTime ?? true,
          isAfterCutoff: todayRow?.isAfterCutoff ?? false,
          officialEndUtc,
          leaveCutoffTime: todayConfig.leave_cutoff_time,
          entrySlots: todayConfig.entry_slots,
          dailyStandardHours: todayConfig.daily_standard_hours,
        },
        autoCheckoutPolicy: {
          shiftHours: AUTO_CHECKOUT_SHIFT_HOURS,
          graceHours: AUTO_CHECKOUT_GRACE_HOURS,
        },
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
      return;
    }

    if (!verifyCsrf(req)) {
      sendJson(res, 403, { error: 'Güvenlik doğrulaması başarısız.' });
      return;
    }

    const body = await readJsonBody(req);

    // ── POST ?action=accept-consents ─────────────────────────────────────────
    if (action === 'accept-consents') {
      const accepted = Array.isArray(body.acceptedConsents) ? body.acceptedConsents : [];
      const latestDocs = await getLatestConsentDocuments();

      for (const doc of latestDocs) {
        const ok = accepted.some(
          (a: { document_type?: string; version?: string }) =>
            a.document_type === doc.document_type && a.version === doc.version,
        );
        if (!ok) {
          sendJson(res, 400, { error: 'Tüm güncel onay metinlerini kabul etmeniz gerekiyor.' });
          return;
        }
      }

      await db.from('staff_consents').insert(
        latestDocs.map((doc) => ({
          employee_id: auth.employee.id,
          document_type: doc.document_type,
          version: doc.version,
          ip,
          user_agent: ua,
        })),
      );

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=scan (Atomik QR okutma) ─────────────────────────────────
    if (action === 'scan') {
      if (auth.employee.status !== 'active') {
        sendJson(res, 403, { error: ERROR_MESSAGES.EMPLOYEE_NOT_ACTIVE });
        return;
      }
      if (auth.employee.must_change_password) {
        sendJson(res, 403, { error: 'Devam etmek için önce geçici şifrenizi değiştirmelisiniz.' });
        return;
      }
      if (auth.needsEmailUpdate) {
        sendJson(res, 403, { error: 'Devam etmek için önce e-posta adresinizi eklemelisiniz.' });
        return;
      }
      if (auth.pendingConsents.length > 0) {
        sendJson(res, 403, { error: 'Güncellenen KVKK/sözleşme metinlerini onaylamanız gerekiyor.' });
        return;
      }

      const rl = await checkRateLimit(`scan:${auth.employee.id}`, 12, 60);
      if (!rl.allowed) {
        sendJson(res, 429, { error: 'Çok sık QR okutma denemesi. Lütfen birkaç saniye bekleyin.' });
        return;
      }

      const qrParsed = parseQrToken(String(body.qrData || ''));
      if (!qrParsed) {
        sendJson(res, 400, { error: ERROR_MESSAGES.TOKEN_INVALID });
        return;
      }

      await autoCloseStaleClockIns(auth.employee.id).catch(() => null);

      const expectedAction =
        body.expectedAction === 'in' || body.expectedAction === 'out'
          ? body.expectedAction
          : undefined;
      if (expectedAction && qrParsed.actionType && expectedAction !== qrParsed.actionType) {
        sendJson(res, 400, {
          error:
            expectedAction === 'in'
              ? 'Giriş butonuna bastınız ancak okutulan QR ÇIKIŞ kodu. Lütfen ekrandan GİRİŞ seçin.'
              : 'Çıkış butonuna bastınız ancak okutulan QR GİRİŞ kodu. Lütfen ekrandan ÇIKIŞ seçin.',
        });
        return;
      }

      const tokenHash = sha256Hex(qrParsed.token);
      const effectiveAction = qrParsed.actionType ?? expectedAction;
      const now = new Date();
      const todayIstanbul = toIstanbulParts(now).dateStr;
      const [configs, settings] = await Promise.all([getStaffSlotConfigs(), getStaffSettingsMap()]);
      const todayConfig = resolveEffectiveSlotConfig(todayIstanbul, configs);

      // Kesim saati (16:00) sonrası giriş politikası: reject ise engelle, accept_flagged ise kabul et
      if (
        effectiveAction === 'in' &&
        isAfterLeaveCutoff(now, todayConfig) &&
        todayConfig.after_cutoff_checkin_mode === 'reject'
      ) {
        sendJson(res, 400, {
          error: 'Giriş saati geçti, yöneticinize başvurun.',
          code: 'AFTER_CUTOFF_REJECTED',
        });
        return;
      }

      if (settings.geofence_enabled === 'true') {
        const lat = Number(body.lat);
        const lng = Number(body.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          sendJson(res, 400, {
            error: 'İşyeri konum doğrulaması aktif. Lütfen konum izni verip tekrar deneyin.',
          });
          return;
        }
        const targetLat = Number(settings.geofence_lat || 41.0663);
        const targetLng = Number(settings.geofence_lng || 28.9126);
        const radiusM = Number(settings.geofence_radius_m || 150);
        const dist = haversineMeters(lat, lng, targetLat, targetLng);
        if (dist > radiusM) {
          sendJson(res, 403, {
            error: 'İşyeri konum alanı dışındasınız. Mesai kaydı yalnızca işyerinde yapılabilir.',
          });
          return;
        }
      }

      const maskSurname = settings.kiosk_mask_surname === 'true';
      const displayName = formatKioskDisplayName(auth.employee.full_name, maskSurname);

      const { data: rpcRows, error: rpcErr } = await db.rpc('staff_consume_qr_and_record', {
        p_token_hash: tokenHash,
        p_employee_id: auth.employee.id,
        p_display_name: displayName,
      });

      if (rpcErr || !Array.isArray(rpcRows) || rpcRows.length === 0) {
        sendJson(res, 500, { error: 'İşlem kaydedilemedi. Lütfen tekrar deneyin.' });
        return;
      }

      const result = rpcRows[0] as {
        ok: boolean;
        error_code: string | null;
        attendance_id: string | null;
        action_type: 'in' | 'out' | null;
        recorded_at_utc: string;
      };

      if (!result.ok) {
        const msg = (result.error_code && ERROR_MESSAGES[result.error_code]) || 'QR okutma başarısız.';
        sendJson(res, 400, { error: msg, code: result.error_code });
        return;
      }

      const timeStr = formatIstanbulTime(result.recorded_at_utc);
      const greeting =
        result.action_type === 'in'
          ? `Hoş geldiniz, ${displayName}`
          : `Görüşmek üzere, ${displayName}`;

      let slotMessage: string | null = null;
      if (result.action_type === 'in') {
        const recordedDay = toIstanbulParts(result.recorded_at_utc).dateStr;
        const cfg = resolveEffectiveSlotConfig(recordedDay, configs);
        const slotInfo = assignEntrySlot(result.recorded_at_utc, cfg);
        slotMessage = slotInfo.isOnTime
          ? `${slotInfo.slot} girişi sayıldı, zamanında`
          : `${slotInfo.slot} girişi sayıldı, ${slotInfo.lateMinutes} dk geç`;

        // Bugün için önceden aktif izinli kaydı varsa silmeden revoked yap
        await revokeActiveLeaveDay(auth.employee.id, recordedDay, 'qr_giriş_geldi').catch(() => null);
      }

      sendJson(res, 200, {
        ok: true,
        actionType: result.action_type,
        recordedAtUtc: result.recorded_at_utc,
        recordedTimeIstanbul: timeStr,
        greeting,
        slotMessage,
        displayName,
      });
      return;
    }

    sendJson(res, 404, { error: 'Geçersiz işlem.' });
  } catch (err) {
    console.error('[staff-portal] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Sunucu hatası oluştu.' });
  }
}

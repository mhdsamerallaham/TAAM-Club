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
import { getAuthenticatedEmployee, getLatestConsentDocuments, getStaffSettingsMap } from './_lib/authHelpers.js';
import { getStaffSupabase } from './_lib/supabase.js';
import { formatKioskDisplayName, sha256Hex } from './_lib/crypto.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import {
  calculateMonthlyAttendance,
  formatIstanbulTime,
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
  try {
    const parsed = JSON.parse(trimmed) as { t?: string; a?: string };
    if (typeof parsed.t === 'string' && parsed.t.length >= 16) {
      return {
        token: parsed.t,
        actionType: parsed.a === 'in' || parsed.a === 'out' ? parsed.a : undefined,
      };
    }
  } catch {
    // Plain token fallback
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
      const nowParts = toIstanbulParts(new Date());
      const defaultMonth = nowParts.dateStr.slice(0, 7);
      const rawMonth = getQueryParam(req, 'month') || defaultMonth;
      const month = /^\d{4}-\d{2}$/.test(rawMonth) ? rawMonth : defaultMonth;

      // Ay başından 7 gün öncesinden ay sonundan 2 gün sonrasına kadar çek (hafta/gece vardiyası sınırları için)
      const [y, m] = month.split('-').map(Number);
      const rangeStart = new Date(Date.UTC(y, m - 1, 1 - 8)).toISOString();
      const rangeEnd = new Date(Date.UTC(y, m, 3)).toISOString();

      const [{ data: logs }, { data: schedules }, { data: allShifts }, { data: latestLog }] =
        await Promise.all([
          db
            .from('staff_attendance_logs')
            .select('id, employee_id, type, at_utc, source, edited_by, edit_reason')
            .eq('employee_id', auth.employee.id)
            .gte('at_utc', rangeStart)
            .lte('at_utc', rangeEnd)
            .order('at_utc', { ascending: true }),
          db
            .from('staff_weekly_schedules')
            .select('work_date, shift_id, is_off_day')
            .eq('employee_id', auth.employee.id)
            .gte('work_date', rangeStart.slice(0, 10))
            .lte('work_date', rangeEnd.slice(0, 10)),
          db.from('staff_shifts').select('*'),
          db
            .from('staff_attendance_logs')
            .select('type, at_utc')
            .eq('employee_id', auth.employee.id)
            .order('at_utc', { ascending: false })
            .limit(1)
            .maybeSingle(),
        ]);

      const shiftMap = new Map(
        ((allShifts ?? []) as { id: string }[]).map((s) => [s.id, s]),
      );
      const dailyShiftByDate: Record<string, typeof auth.employee.shift> = {};
      for (const sc of (schedules ?? []) as {
        work_date: string;
        shift_id: string | null;
        is_off_day: boolean;
      }[]) {
        dailyShiftByDate[sc.work_date] = sc.is_off_day
          ? null
          : sc.shift_id
            ? ((shiftMap.get(sc.shift_id) as typeof auth.employee.shift) ?? null)
            : null;
      }

      const settings = await getStaffSettingsMap();
      const defaultWeeklyTargetHours = Number(settings.weekly_target_hours || 48);

      const summary = calculateMonthlyAttendance((logs ?? []) as AttendanceLogRecord[], {
        month,
        shift: auth.employee.shift ?? null,
        dailyShiftByDate,
        defaultWeeklyTargetHours,
      });

      sendJson(res, 200, {
        month,
        summary,
        isClockedIn: latestLog?.type === 'in',
        lastActionAt: latestLog?.at_utc ?? null,
        lastActionTime: latestLog?.at_utc ? formatIstanbulTime(latestLog.at_utc) : null,
        geofenceEnabled: settings.geofence_enabled === 'true',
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

    // ── POST ?action=accept-consents (Sürüm güncellendiğinde yeniden onay) ───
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

      const expectedAction = body.expectedAction === 'in' || body.expectedAction === 'out' ? body.expectedAction : undefined;
      if (expectedAction && qrParsed.actionType && expectedAction !== qrParsed.actionType) {
        sendJson(res, 400, {
          error:
            expectedAction === 'in'
              ? 'Giriş butonuna bastınız ancak okutulan QR ÇIKIŞ kodu. Lütfen ekrandan GİRİŞ seçin.'
              : 'Çıkış butonuna bastınız ancak okutulan QR GİRİŞ kodu. Lütfen ekrandan ÇIKIŞ seçin.',
        });
        return;
      }

      const settings = await getStaffSettingsMap();

      // Opsiyonel geofence (varsayılan KAPALI)
      if (settings.geofence_enabled === 'true') {
        const lat = Number(body.lat);
        const lng = Number(body.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          sendJson(res, 400, { error: 'İşyeri konum doğrulaması aktif. Lütfen konum izni verip tekrar deneyin.' });
          return;
        }
        const targetLat = Number(settings.geofence_lat || 41.0663);
        const targetLng = Number(settings.geofence_lng || 28.9126);
        const radiusM = Number(settings.geofence_radius_m || 150);
        const dist = haversineMeters(lat, lng, targetLat, targetLng);
        if (dist > radiusM) {
          sendJson(res, 403, { error: 'İşyeri konum alanı dışındasınız. Mesai kaydı yalnızca işyerinde yapılabilir.' });
          return;
        }
      }

      const maskSurname = settings.kiosk_mask_surname === 'true';
      const displayName = formatKioskDisplayName(auth.employee.full_name, maskSurname);
      const tokenHash = sha256Hex(qrParsed.token);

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

      sendJson(res, 200, {
        ok: true,
        actionType: result.action_type,
        recordedAtUtc: result.recorded_at_utc,
        recordedTimeIstanbul: timeStr,
        greeting,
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

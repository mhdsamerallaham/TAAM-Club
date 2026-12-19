import QRCode from 'qrcode';
import {
  type ApiReq,
  type ApiRes,
  getClientIp,
  getQueryParam,
  readJsonBody,
  sendJson,
} from './_lib/http.js';
import {
  clearCookie,
  ensureCsrfCookie,
  KIOSK_SESSION_COOKIE,
  setSignedHttpOnlyCookie,
  verifyCsrf,
} from './_lib/cookies.js';
import { generateSecureToken, sha256Hex, verifyPassword } from './_lib/crypto.js';
import { getAuthenticatedKiosk, getStaffSettingsMap } from './_lib/authHelpers.js';
import { getStaffSupabase } from './_lib/supabase.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { writeAuditLog } from './_lib/audit.js';
import { formatIstanbulTime } from '../../src/features/staff/attendanceCalc.js';

const KIOSK_SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 180; // 180 gün (admin panelden anında iptal edilebilir)

// TAAM by Güzide Mertcan — Doğrulanmış Google Haritalar İşletme Konumu
// https://maps.app.goo.gl/8Gx14NSJN14ifuhcA
const DEFAULT_BUSINESS_LAT = 41.0935506;
const DEFAULT_BUSINESS_LNG = 28.9193498;
const DEFAULT_KIOSK_RADIUS_M = 100;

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

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const action = getQueryParam(req, 'action');
  const method = (req.method || 'GET').toUpperCase();
  const ip = getClientIp(req);

  try {
    // ── GET ?action=me ───────────────────────────────────────────────────────
    if (method === 'GET' && action === 'me') {
      const csrfToken = ensureCsrfCookie(req, res);
      const kiosk = await getAuthenticatedKiosk(req);
      if (!kiosk) {
        sendJson(res, 200, { authenticated: false, csrfToken });
        return;
      }
      const settings = await getStaffSettingsMap();
      sendJson(res, 200, {
        authenticated: true,
        csrfToken,
        deviceLabel: kiosk.device_label,
        qrTtlSeconds: Math.max(15, Math.min(120, Number(settings.qr_ttl_seconds || 30))),
      });
      return;
    }

    // ── GET ?action=status&tokenId=... (2 sn hafif polling) ──────────────────
    if (method === 'GET' && action === 'status') {
      const kiosk = await getAuthenticatedKiosk(req);
      if (!kiosk) {
        sendJson(res, 401, { error: 'Kiosk oturumu gerekli.' });
        return;
      }

      const tokenId = getQueryParam(req, 'tokenId');
      if (!tokenId) {
        sendJson(res, 400, { error: 'tokenId gerekli.' });
        return;
      }

      const db = getStaffSupabase();
      const { data: row } = await db
        .from('staff_qr_tokens')
        .select('id, action_type, expires_at, used_at, display_name_snapshot, completed_at_utc')
        .eq('id', tokenId)
        .eq('kiosk_session_id', kiosk.id)
        .maybeSingle();

      if (!row) {
        sendJson(res, 404, { status: 'not_found' });
        return;
      }

      if (row.used_at && row.display_name_snapshot) {
        const timeStr = formatIstanbulTime(row.completed_at_utc || row.used_at);
        const greeting =
          row.action_type === 'in'
            ? `Hoş geldiniz, ${row.display_name_snapshot}`
            : `Görüşmek üzere, ${row.display_name_snapshot}`;
        // Kiosk ekranında SADECE karşılama mesajı ve saat döner; başka hiçbir kişisel veri dönmez!
        sendJson(res, 200, {
          status: 'used',
          actionType: row.action_type,
          greeting,
          timeIstanbul: timeStr,
        });
        return;
      }

      if (new Date(row.expires_at) <= new Date()) {
        sendJson(res, 200, { status: 'expired' });
        return;
      }

      sendJson(res, 200, {
        status: 'pending',
        expiresAt: row.expires_at,
        serverNow: new Date().toISOString(),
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
    const db = getStaffSupabase();

    // ── POST ?action=login ───────────────────────────────────────────────────
    if (action === 'login') {
      const rl = await checkRateLimit(`kiosk-login:${ip}`, 8, 900);
      if (!rl.allowed) {
        sendJson(res, rl.unavailable ? 503 : 429, {
          error: rl.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.'
            : 'Çok fazla başarısız kiosk giriş denemesi. 15 dakika sonra tekrar deneyin.',
        });
        return;
      }

      const storedHash = process.env.STAFF_KIOSK_PASSWORD_HASH || '';
      if (!storedHash) {
        sendJson(res, 503, { error: 'Kiosk şifresi sunucuda tanımlanmamış.' });
        return;
      }

      const password = String(body.password || '');
      const deviceLabel = String(body.deviceLabel || 'İşletme Kiosk').trim().slice(0, 80) || 'İşletme Kiosk';

      if (!verifyPassword(password, storedHash)) {
        sendJson(res, 401, { error: 'Kiosk şifresi hatalı.' });
        return;
      }

      const rawToken = generateSecureToken(32);
      const { data: created, error } = await db
        .from('staff_kiosk_sessions')
        .insert({
          device_label: deviceLabel,
          token_hash: sha256Hex(rawToken),
        })
        .select('id, device_label')
        .single();

      if (error || !created) {
        sendJson(res, 500, { error: 'Kiosk oturumu başlatılamadı.' });
        return;
      }

      setSignedHttpOnlyCookie(res, KIOSK_SESSION_COOKIE, rawToken, KIOSK_SESSION_MAX_AGE_SEC);
      await writeAuditLog({
        actorType: 'kiosk',
        actorId: created.id,
        action: 'kiosk_session_created',
        targetId: created.id,
        details: { device_label: created.device_label },
      });

      sendJson(res, 200, { ok: true, deviceLabel: created.device_label });
      return;
    }

    // ── POST ?action=logout ──────────────────────────────────────────────────
    if (action === 'logout') {
      const kiosk = await getAuthenticatedKiosk(req);
      if (kiosk) {
        await db
          .from('staff_kiosk_sessions')
          .update({ revoked_at: new Date().toISOString() })
          .eq('id', kiosk.id);
      }
      clearCookie(res, KIOSK_SESSION_COOKIE);
      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=token (Tek kullanımlık 128+ bit QR token üretimi) ───────
    if (action === 'token') {
      const kiosk = await getAuthenticatedKiosk(req);
      if (!kiosk) {
        sendJson(res, 401, { error: 'Kiosk oturumu geçersiz.' });
        return;
      }

      // Rate limit: dakikada en fazla 25 QR token
      const rl = await checkRateLimit(`kiosk-token:${kiosk.id}`, 25, 60);
      if (!rl.allowed) {
        sendJson(res, rl.unavailable ? 503 : 429, {
          error: rl.unavailable
            ? 'Güvenlik servisi geçici olarak kullanılamıyor. Lütfen birkaç saniye sonra tekrar deneyin.'
            : 'Çok hızlı QR üretimi. Lütfen birkaç saniye bekleyin.',
        });
        return;
      }

      const actionType = body.actionType === 'in' || body.actionType === 'out' ? body.actionType : null;
      if (!actionType) {
        sendJson(res, 400, { error: 'Geçersiz işlem tipi.' });
        return;
      }

      const settings = await getStaffSettingsMap();

      // ── ZORUNLU İŞLETME KONUM KİLİDİ (100 m dairesel alan) ────────────────
      // QR oluşturucu linki işletme dışından açılıp fazla mesai yazdırılmasını engeller.
      const lat = Number(body.lat);
      const lng = Number(body.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        sendJson(res, 403, {
          error:
            'İşletmede değilsiniz veya konum izni verilmedi. QR kodu yalnızca işletme konumundan (100 m içinde) oluşturulabilir.',
          code: 'LOCATION_REQUIRED',
        });
        return;
      }

      const businessLat = Number(settings.kiosk_lat || DEFAULT_BUSINESS_LAT);
      const businessLng = Number(settings.kiosk_lng || DEFAULT_BUSINESS_LNG);
      const radiusMeters = Math.max(20, Number(settings.kiosk_radius_m || DEFAULT_KIOSK_RADIUS_M));
      const distanceMeters = Math.round(haversineMeters(lat, lng, businessLat, businessLng));

      if (distanceMeters > radiusMeters) {
        sendJson(res, 403, {
          error: `İşletmede değilsiniz (yaklaşık ${distanceMeters} m uzaktasınız). QR kodu yalnızca işletmenin ${radiusMeters} m çevresinden oluşturulabilir.`,
          code: 'OUT_OF_GEOFENCE',
          distanceMeters,
        });
        return;
      }

      const ttlSeconds = Math.max(45, Math.min(120, Number(settings.qr_ttl_seconds || 45)));
      const now = Date.now();
      const expiresAt = new Date(now + ttlSeconds * 1000).toISOString();

      // En az 128 bit (24 byte = 192 bit) kriptografik rastgele token — kişisel bilgi YOK
      const rawToken = generateSecureToken(24);
      const tokenHash = sha256Hex(rawToken);

      const { data: inserted, error } = await db
        .from('staff_qr_tokens')
        .insert({
          token_hash: tokenHash,
          action_type: actionType,
          expires_at: expiresAt,
          kiosk_session_id: kiosk.id,
        })
        .select('id')
        .single();

      if (error || !inserted) {
        sendJson(res, 500, { error: 'QR kodu üretilemedi.' });
        return;
      }

      // Normal telefon kamerasından okutulduğunda doğrudan Personel Portalı'nı açıp
      // otomatik giriş/çıkış yapabilmesi için tam URL formatında QR üretilir.
      const reqOrigin =
        typeof req.headers.origin === 'string' && /^https?:\/\//.test(req.headers.origin)
          ? req.headers.origin.replace(/\/+$/, '')
          : 'https://www.taamclub.com';
      const qrPayload = `${reqOrigin}/personel-portali?qt=${encodeURIComponent(rawToken)}&qa=${actionType}`;
      const qrDataUrl = await QRCode.toDataURL(qrPayload, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 340,
        color: { dark: '#002664', light: '#FFFFFF' },
      });

      sendJson(res, 200, {
        tokenId: inserted.id,
        actionType,
        qrDataUrl,
        expiresAt,
        ttlSeconds,
        serverNow: new Date(now).toISOString(),
      });
      return;
    }

    sendJson(res, 404, { error: 'Geçersiz işlem.' });
  } catch (err) {
    console.error('[staff-kiosk] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Sunucu hatası oluştu.' });
  }
}

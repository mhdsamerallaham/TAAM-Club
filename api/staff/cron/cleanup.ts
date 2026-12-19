import { type ApiReq, type ApiRes, sendJson } from '../_lib/http.js';
import { getStaffSupabase } from '../_lib/supabase.js';
import { autoCloseStaleClockIns } from '../_lib/autoCheckout.js';
import { reconcileStaffLeaveDays } from '../_lib/leaveReconciler.js';

/**
 * Günlük temizlik + izinli gün onarım cron ucu (vercel.json -> 0 3 * * *).
 * Süresi dolmuş OTP, QR token, oturum, rate-limit kayıtlarını temizler,
 * 8s mesai + 5s bekleme sonrası açık kalan girişleri otomatik kapatır ve
 * son 35 günde kesimi geçmiş eksik izinli gün kayıtlarını idempotent tamamlar.
 * CRON_SECRET ile korunur.
 */
export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    sendJson(res, 401, { error: 'Yetkisiz cron isteği.' });
    return;
  }

  try {
    const db = getStaffSupabase();
    const [cleanupRes, reservationLookupCleanupRes, autoCheckout, leaveReconcile] = await Promise.all([
      db.rpc('staff_cleanup_expired'),
      Promise.resolve(db.rpc('reservation_cleanup_lookup_attempts', { p_hours: 24 })).catch(() => ({
        data: null,
        error: null,
      })),
      autoCloseStaleClockIns(),
      reconcileStaffLeaveDays({
        lookbackDays: 35,
        actorType: 'cron',
        actorId: 'cron:cleanup-reconcile',
      }).catch(() => null),
    ]);
    if (cleanupRes.error) {
      sendJson(res, 500, { error: 'Temizlik çalıştırılamadı.' });
      return;
    }
    sendJson(res, 200, {
      ok: true,
      result: Array.isArray(cleanupRes.data) ? cleanupRes.data[0] : cleanupRes.data,
      deletedReservationLookupAttempts: reservationLookupCleanupRes?.error
        ? null
        : (reservationLookupCleanupRes?.data ?? 0),
      autoCheckout,
      leaveReconcile,
    });
  } catch (err) {
    console.error('[staff-cron] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Cron hatası.' });
  }
}

import { type ApiReq, type ApiRes, sendJson } from '../_lib/http.js';
import { reconcileStaffLeaveDays } from '../_lib/leaveReconciler.js';

/**
 * Günlük İzinli Gün Kayıt Cron Ucu (CRON_SECRET ile korunur).
 * - Kesim saati (16:00 Istanbul = 13:00 UTC) sonrasında çalıştırılır.
 * - Idempotent ve kendini onaran: son 35 günde kesimi geçmiş ama kaydı olmayan günleri tamamlar.
 * - Not: Vercel Hobby planı en fazla 2 cron desteklediğinden bu uç nokta hem standalone
 *   çağrılabilir hem de `cleanup.ts` cron'u içinde otomatik olarak çalıştırılır.
 */
export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    sendJson(res, 401, { error: 'Yetkisiz cron isteği.' });
    return;
  }

  try {
    const result = await reconcileStaffLeaveDays({
      lookbackDays: 35,
      actorType: 'cron',
      actorId: 'cron:leave-days',
    });
    sendJson(res, 200, { ok: true, result });
  } catch (err) {
    console.error('[staff-leave-cron] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'İzinli gün cron işlemi başarısız.' });
  }
}

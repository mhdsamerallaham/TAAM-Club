import { type ApiReq, type ApiRes, sendJson } from '../_lib/http.js';
import { getStaffSupabase } from '../_lib/supabase.js';

/**
 * Günlük temizlik cron ucu (vercel.json -> 0 3 * * *).
 * Süresi dolmuş OTP, QR token, oturum ve rate-limit kayıtlarını temizler.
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
    const { data, error } = await db.rpc('staff_cleanup_expired');
    if (error) {
      sendJson(res, 500, { error: 'Temizlik çalıştırılamadı.' });
      return;
    }
    sendJson(res, 200, { ok: true, result: Array.isArray(data) ? data[0] : data });
  } catch (err) {
    console.error('[staff-cron] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'Cron hatası.' });
  }
}

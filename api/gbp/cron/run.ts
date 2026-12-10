import { type ApiReq, type ApiRes, sendJson } from '../../staff/_lib/http.js';
import { runGbpBot } from '../_lib/botRunner.js';

/**
 * Günlük Google Yorumlar Cevap Botu Cron Ucu (vercel.json -> 0 8 * * * UTC = 11:00 Istanbul).
 * CRON_SECRET ile korunur. Aynı gün içinde tekrar çalışsa bile günlük limiti (10) aşmaz (idempotent).
 */
export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    sendJson(res, 401, { error: 'Yetkisiz cron isteği.' });
    return;
  }

  try {
    const summary = await runGbpBot({
      triggerSource: 'cron',
      triggeredBy: 'vercel-cron',
    });
    sendJson(res, 200, { ok: true, summary });
  } catch (err) {
    console.error('[gbp-cron] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, { error: 'GBP cron çalıştırılamadı.' });
  }
}

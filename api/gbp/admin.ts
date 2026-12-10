import { z } from 'zod';
import {
  type ApiReq,
  type ApiRes,
  getQueryParam,
  readJsonBody,
  sendJson,
} from '../staff/_lib/http.js';
import { verifyAdminRequest } from '../staff/_lib/adminAuth.js';
import { getStaffSupabase } from '../staff/_lib/supabase.js';
import { checkRateLimit } from '../staff/_lib/rateLimit.js';
import { toIstanbulParts } from '../../src/features/staff/attendanceCalc.js';
import { getGbpSettings, runGbpBot, writeGbpAudit } from './_lib/botRunner.js';
import { MockGoogleReviewsClient, RealGoogleReviewsClient } from './_lib/googleClient.js';
import { createReplyGenerator, validateGeneratedReply } from './_lib/replyGenerator.js';

export default async function handler(req: ApiReq, res: ApiRes): Promise<void> {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    sendJson(res, 401, {
      error: 'Yetkili Supabase admin oturumu gereklidir. Lütfen info@taamclub.com ile giriş yapın.',
    });
    return;
  }

  const method = (req.method || 'GET').toUpperCase();
  const action = getQueryParam(req, 'action');
  const db = getStaffSupabase();

  try {
    // ── GET ?action=overview ─────────────────────────────────────────────────
    if (method === 'GET' && action === 'overview') {
      const todayIstanbul = toIstanbulParts(new Date()).dateStr;
      const statusFilter = getQueryParam(req, 'status') || 'all';
      const searchQ = (getQueryParam(req, 'q') || '').trim().toLowerCase();

      const [
        { data: settings, error: setErr },
        { data: oauth },
        { data: counter },
        { data: replies },
        { data: runLogs },
        { data: auditLogs },
      ] = await Promise.all([
        db.from('gbp_settings').select('*').eq('id', 1).single(),
        db
          .from('gbp_oauth')
          .select('status, connected_email, account_id, location_id, location_title, token_expires_at, last_error, updated_at')
          .eq('id', 1)
          .single(),
        db
          .from('gbp_daily_counter')
          .select('day_istanbul, used_count')
          .eq('day_istanbul', todayIstanbul)
          .maybeSingle(),
        db
          .from('gbp_review_replies')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(200),
        db
          .from('gbp_run_logs')
          .select('*')
          .order('started_at', { ascending: false })
          .limit(20),
        db
          .from('gbp_audit_logs')
          .select('id, actor_type, actor_id, action, target_id, created_at')
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      if (setErr || !settings) {
        sendJson(res, 500, {
          error: 'Google Yorumlar tabloları bulunamadı. Lütfen 009_gbp_reviews_bot.sql migration dosyasını Supabase SQL Editor\'da çalıştırın.',
        });
        return;
      }

      const filteredReplies = (replies ?? []).filter((r: Record<string, unknown>) => {
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (searchQ) {
          const hay = `${r.reviewer_first_name || ''} ${r.comment_excerpt || ''} ${r.generated_reply || ''} ${r.review_id || ''}`.toLowerCase();
          if (!hay.includes(searchQ)) return false;
        }
        return true;
      });

      const stats = {
        total: (replies ?? []).length,
        sent: (replies ?? []).filter((r: { status: string }) => r.status === 'sent').length,
        draft: (replies ?? []).filter((r: { status: string }) => r.status === 'draft').length,
        needsReview: (replies ?? []).filter((r: { status: string }) => r.status === 'needs_review').length,
        error: (replies ?? []).filter((r: { status: string }) => r.status === 'error').length,
      };

      sendJson(res, 200, {
        todayIstanbul,
        dailyUsed: counter?.used_count ?? 0,
        settings,
        oauth: oauth ?? { status: 'disconnected' },
        replies: filteredReplies,
        stats,
        runLogs: runLogs ?? [],
        auditLogs: auditLogs ?? [],
        envReady: {
          googleOauthConfigured: Boolean(
            process.env.GOOGLE_OAUTH_CLIENT_ID && process.env.GOOGLE_OAUTH_CLIENT_SECRET,
          ),
          encryptionKeyConfigured: Boolean(
            process.env.GBP_ENCRYPTION_KEY && process.env.GBP_ENCRYPTION_KEY.length >= 32,
          ),
          geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
          claudeConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
        },
      });
      return;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Yöntem desteklenmiyor.' });
      return;
    }

    const rl = await checkRateLimit(`gbp-admin:${admin.id}`, 40, 60);
    if (!rl.allowed) {
      sendJson(res, 429, { error: 'Çok sık istek gönderildi. Lütfen birkaç saniye bekleyin.' });
      return;
    }

    const body = await readJsonBody(req);

    // ── POST ?action=save-settings ───────────────────────────────────────────
    if (action === 'save-settings') {
      const schema = z.object({
        daily_limit: z.number().int().min(1).max(50).optional(),
        auto_send_min_stars: z.number().int().min(1).max(6).optional(),
        dry_run: z.boolean().optional(),
        is_paused: z.boolean().optional(),
        use_mock: z.boolean().optional(),
        reply_to_star_only: z.boolean().optional(),
        lookback_days: z.number().int().min(1).max(365).optional(),
        sort_order: z.enum(['newest', 'rating_desc', 'rating_asc']).optional(),
        retention_days: z.number().int().min(30).max(730).optional(),
        reply_provider: z.enum(['gemini', 'claude']).optional(),
        brand_name: z.string().trim().min(2).max(100).optional(),
        brand_intro: z.string().trim().min(5).max(500).optional(),
        brand_tone: z.string().trim().min(3).max(300).optional(),
        signature: z.string().trim().min(2).max(80).optional(),
        contact_whatsapp: z.string().trim().min(7).max(30).optional(),
        contact_email: z.string().trim().email().max(120).optional(),
        allow_complimentary_invite: z.boolean().optional(),
        use_reviewer_first_name: z.boolean().optional(),
        languages: z.array(z.enum(['tr', 'en', 'ar'])).min(1).max(3).optional(),
        forbidden_phrases: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
        example_replies: z.array(z.string().trim().min(10).max(500)).max(5).optional(),
      });

      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, {
          error: parsed.error.issues[0]?.message || 'Geçersiz ayar verisi.',
        });
        return;
      }

      const { error } = await db
        .from('gbp_settings')
        .update({
          ...parsed.data,
          updated_by: admin.email,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      if (error) {
        sendJson(res, 500, { error: 'Ayarlar kaydedilemedi.' });
        return;
      }

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'settings_updated',
        details: parsed.data,
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=toggle-pause (Kill switch) ──────────────────────────────
    if (action === 'toggle-pause') {
      const isPaused = Boolean(body.is_paused);
      await db
        .from('gbp_settings')
        .update({ is_paused: isPaused, updated_by: admin.email, updated_at: new Date().toISOString() })
        .eq('id', 1);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: isPaused ? 'bot_paused' : 'bot_resumed',
      });

      sendJson(res, 200, { ok: true, is_paused: isPaused });
      return;
    }

    // ── POST ?action=select-location ─────────────────────────────────────────
    if (action === 'select-location') {
      const schema = z.object({
        accountId: z.string().trim().min(1).max(120),
        locationId: z.string().trim().min(1).max(120),
        locationTitle: z.string().trim().min(1).max(200),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Geçersiz konum seçimi.' });
        return;
      }

      await db
        .from('gbp_oauth')
        .update({
          account_id: parsed.data.accountId,
          location_id: parsed.data.locationId,
          location_title: parsed.data.locationTitle,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'location_selected',
        details: parsed.data,
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=disconnect ──────────────────────────────────────────────
    if (action === 'disconnect') {
      await db
        .from('gbp_oauth')
        .update({
          status: 'disconnected',
          connected_email: null,
          access_token_enc: null,
          refresh_token_enc: null,
          token_expires_at: null,
          last_error: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'oauth_disconnected',
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=run-now ("Şimdi Çalıştır" — günlük limite uyar) ─────────
    if (action === 'run-now') {
      const summary = await runGbpBot({
        triggerSource: 'manual',
        triggeredBy: admin.email,
      });
      sendJson(res, 200, { ok: true, summary });
      return;
    }

    // ── POST ?action=approve-send (Taslağı onayla & gönder — günlük limite DAHİL DEĞİL)
    if (action === 'approve-send') {
      const schema = z.object({
        id: z.string().uuid(),
        replyText: z.string().trim().min(20).max(950),
      });
      const parsed = schema.safeParse(body);
      if (!parsed.success) {
        sendJson(res, 400, { error: 'Cevap metni 20 ile 950 karakter arasında olmalıdır.' });
        return;
      }

      const settings = await getGbpSettings();
      const { data: row } = await db
        .from('gbp_review_replies')
        .select('*')
        .eq('id', parsed.data.id)
        .single();

      if (!row) {
        sendJson(res, 404, { error: 'Yorum kaydı bulunamadı.' });
        return;
      }
      if (row.status === 'sent') {
        sendJson(res, 409, { error: 'Bu yoruma zaten cevap gönderilmiş.' });
        return;
      }

      const validation = validateGeneratedReply(parsed.data.replyText, {
        expectedLang: (row.detected_lang as 'tr' | 'en' | 'ar') || 'tr',
        settings,
      });
      if (!validation.valid) {
        sendJson(res, 400, { error: `Cevap doğrulaması geçmedi: ${validation.reasons.join(' ')}` });
        return;
      }

      if (settings.dry_run) {
        await db
          .from('gbp_review_replies')
          .update({
            generated_reply: parsed.data.replyText,
            status: 'approved',
            mode: 'dry_run',
            error_message: 'DRY-RUN açık olduğu için Google\'a gönderilmedi, onaylandı olarak kaydedildi.',
            updated_at: new Date().toISOString(),
          })
          .eq('id', row.id);

        await writeGbpAudit({
          actorType: 'admin',
          actorId: admin.email,
          action: 'reply_approved_dry_run',
          targetId: row.review_id,
        });

        sendJson(res, 200, { ok: true, dryRun: true });
        return;
      }

      const client = settings.use_mock ? new MockGoogleReviewsClient() : new RealGoogleReviewsClient();
      const replyRes = await client.updateReply(row.review_name || row.review_id, parsed.data.replyText);

      await db
        .from('gbp_review_replies')
        .update({
          generated_reply: parsed.data.replyText,
          status: 'sent',
          mode: 'manual',
          sent_at: new Date().toISOString(),
          google_reply_state: replyRes.replyState,
          policy_violation: replyRes.policyViolation ?? null,
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'reply_approved_and_sent',
        targetId: row.review_id,
      });

      sendJson(res, 200, { ok: true, dryRun: false, replyState: replyRes.replyState });
      return;
    }

    // ── POST ?action=reject ──────────────────────────────────────────────────
    if (action === 'reject') {
      const id = String(body.id || '');
      if (!id) {
        sendJson(res, 400, { error: 'id gerekli.' });
        return;
      }
      await db
        .from('gbp_review_replies')
        .update({ status: 'rejected', updated_at: new Date().toISOString() })
        .eq('id', id);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'reply_rejected',
        targetId: id,
      });

      sendJson(res, 200, { ok: true });
      return;
    }

    // ── POST ?action=regenerate ──────────────────────────────────────────────
    if (action === 'regenerate') {
      const id = String(body.id || '');
      const { data: row } = await db
        .from('gbp_review_replies')
        .select('*')
        .eq('id', id)
        .single();

      if (!row) {
        sendJson(res, 404, { error: 'Yorum kaydı bulunamadı.' });
        return;
      }

      const settings = await getGbpSettings();
      const generator = createReplyGenerator(settings.reply_provider);
      const gen = await generator.generate({
        review: {
          reviewId: row.review_id,
          reviewName: row.review_name || row.review_id,
          reviewerName: row.reviewer_first_name || 'Misafir',
          starRating: row.star_rating,
          comment: row.comment_excerpt || '',
          createTime: row.review_create_time || row.created_at,
          hasReply: false,
        },
        detectedLang: (row.detected_lang as 'tr' | 'en' | 'ar') || 'tr',
        reviewerFirstName: row.reviewer_first_name,
        settings,
        recentReplies: row.generated_reply ? [row.generated_reply] : [],
      });

      await db
        .from('gbp_review_replies')
        .update({
          generated_reply: gen.reply,
          status: 'draft',
          provider: gen.provider,
          model: gen.model,
          latency_ms: gen.latencyMs,
          error_message: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', row.id);

      await writeGbpAudit({
        actorType: 'admin',
        actorId: admin.email,
        action: 'reply_regenerated',
        targetId: row.review_id,
      });

      sendJson(res, 200, { ok: true, reply: gen.reply });
      return;
    }

    sendJson(res, 404, { error: 'Geçersiz GBP admin işlemi.' });
  } catch (err) {
    console.error('[gbp-admin] Hata:', err instanceof Error ? err.message : 'UNKNOWN');
    sendJson(res, 500, {
      error: err instanceof Error ? err.message : 'Sunucu hatası oluştu.',
    });
  }
}

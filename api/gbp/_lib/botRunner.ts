import { getStaffSupabase } from '../../staff/_lib/supabase.js';
import { toIstanbulParts } from '../../../src/features/staff/attendanceCalc.js';
import {
  GoogleApiError,
  MockGoogleReviewsClient,
  RealGoogleReviewsClient,
} from './googleClient.js';
import {
  createReplyGenerator,
  detectReviewLanguage,
  detectSuspiciousOrInjection,
  extractReviewerFirstName,
  validateGeneratedReply,
} from './replyGenerator.js';
import type {
  GbpReplyMode,
  GbpReplyStatus,
  GbpReview,
  GbpSettings,
  GoogleReviewsClient,
  ReplyGenerator,
} from './types.js';

export const MIN_AUTO_SEND_STARS = 4;

/**
 * 3 yıldız ve altındaki, şüpheli/hukuki riskli veya doğrulamadan geçmeyen
 * yorumlar ASLA otomatik yayınlanmaz — her zaman 'needs_review' (onay bekliyor) olur.
 */
export function resolveReplyPublishDecision(params: {
  starRating: number;
  suspicious: { flagged: boolean; reason?: string };
  validation: { valid: boolean; reasons: string[] };
  dryRun: boolean;
  autoSendMinStars: number;
}): { action: 'auto_send' | 'draft' | 'needs_review'; reason: string | null } {
  if (params.suspicious.flagged) {
    return {
      action: 'needs_review',
      reason:
        params.suspicious.reason === 'prompt_injection_detected'
          ? 'Yorumda yönlendirme/prompt injection şüphesi tespit edildi; yönetici onayı gerekli.'
          : 'Yorumda hakaret/hukuki risk tespit edildi; yönetici onayı gerekli.',
    };
  }
  if (!params.validation.valid) {
    return {
      action: 'needs_review',
      reason: `Çıktı doğrulaması geçmedi: ${params.validation.reasons.join(' ')}`,
    };
  }
  if (params.starRating <= 3) {
    return {
      action: 'needs_review',
      reason: '3 yıldız ve altı yorumlar güvenlik politikası gereği yönetici onayı olmadan yayınlanmaz.',
    };
  }
  if (params.dryRun) {
    return { action: 'draft', reason: null };
  }
  const effectiveMinStars = Math.max(MIN_AUTO_SEND_STARS, params.autoSendMinStars);
  if (params.starRating >= effectiveMinStars) {
    return { action: 'auto_send', reason: null };
  }
  return { action: 'draft', reason: null };
}

export function selectCandidateReviews(
  allReviews: GbpReview[],
  options: {
    lookbackDays: number;
    sortOrder: GbpSettings['sort_order'];
    replyToStarOnly: boolean;
    alreadyHandledIds: Set<string>;
    nowMs?: number;
  },
): GbpReview[] {
  const nowMs = options.nowMs ?? Date.now();
  const minTimeMs = nowMs - options.lookbackDays * 24 * 60 * 60 * 1000;

  const filtered = allReviews.filter((r) => {
    if (r.hasReply) return false;
    if (r.isSuspendedOrFlagged) return false;
    if (options.alreadyHandledIds.has(r.reviewId)) return false;
    if (!options.replyToStarOnly && !r.comment.trim()) return false;
    const createdMs = new Date(r.createTime).getTime();
    if (Number.isFinite(createdMs) && createdMs < minTimeMs) return false;
    return true;
  });

  filtered.sort((a, b) => {
    if (options.sortOrder === 'rating_desc') {
      return b.starRating - a.starRating || b.createTime.localeCompare(a.createTime);
    }
    if (options.sortOrder === 'rating_asc') {
      return a.starRating - b.starRating || b.createTime.localeCompare(a.createTime);
    }
    return b.createTime.localeCompare(a.createTime);
  });

  return filtered;
}

export async function writeGbpAudit(params: {
  actorType: 'admin' | 'cron' | 'system';
  actorId: string;
  action: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
}): Promise<void> {
  const db = getStaffSupabase();
  await db.from('gbp_audit_logs').insert({
    actor_type: params.actorType,
    actor_id: params.actorId,
    action: params.action,
    target_id: params.targetId ?? null,
    details_json: params.details ?? {},
  });
}

export async function getGbpSettings(): Promise<GbpSettings> {
  const db = getStaffSupabase();
  const { data, error } = await db.from('gbp_settings').select('*').eq('id', 1).single();
  if (error || !data) {
    throw new Error('GBP_SETTINGS_NOT_FOUND: Lütfen 009_gbp_reviews_bot.sql migration dosyasını çalıştırın.');
  }
  return data as GbpSettings;
}

export interface BotRunSummary {
  status: 'ok' | 'paused' | 'disconnected' | 'limit_reached' | 'error';
  dryRun: boolean;
  usedMock: boolean;
  fetchedCount: number;
  unrepliedCount: number;
  processedCount: number;
  sentCount: number;
  draftCount: number;
  needsReviewCount: number;
  errorCount: number;
  dailyUsedAfter: number;
  dailyLimit: number;
  summaryMessage: string;
}

export async function runGbpBot(params: {
  triggerSource: 'cron' | 'manual';
  triggeredBy: string;
}): Promise<BotRunSummary> {
  const startedAt = new Date().toISOString();
  const db = getStaffSupabase();
  const todayIstanbul = toIstanbulParts(new Date()).dateStr;
  const settings = await getGbpSettings();

  const recordRunLog = async (res: BotRunSummary) => {
    await db.from('gbp_run_logs').insert({
      trigger_source: params.triggerSource,
      triggered_by: params.triggeredBy,
      dry_run: res.dryRun,
      used_mock: res.usedMock,
      fetched_count: res.fetchedCount,
      unreplied_count: res.unrepliedCount,
      processed_count: res.processedCount,
      sent_count: res.sentCount,
      draft_count: res.draftCount,
      needs_review_count: res.needsReviewCount,
      error_count: res.errorCount,
      status: res.status,
      summary_message: res.summaryMessage,
      started_at: startedAt,
      finished_at: new Date().toISOString(),
    });
    return res;
  };

  const { data: counterRow } = await db
    .from('gbp_daily_counter')
    .select('used_count')
    .eq('day_istanbul', todayIstanbul)
    .maybeSingle();
  let dailyUsed = counterRow?.used_count ?? 0;

  // 1. Kill switch kontrolü
  if (settings.is_paused) {
    return recordRunLog({
      status: 'paused',
      dryRun: settings.dry_run,
      usedMock: settings.use_mock,
      fetchedCount: 0,
      unrepliedCount: 0,
      processedCount: 0,
      sentCount: 0,
      draftCount: 0,
      needsReviewCount: 0,
      errorCount: 0,
      dailyUsedAfter: dailyUsed,
      dailyLimit: settings.daily_limit,
      summaryMessage: 'Bot duraklatılmış durumda (Kill Switch aktif). İşlem yapılmadı.',
    });
  }

  // 2. Günlük limit kontrolü
  if (dailyUsed >= settings.daily_limit) {
    return recordRunLog({
      status: 'limit_reached',
      dryRun: settings.dry_run,
      usedMock: settings.use_mock,
      fetchedCount: 0,
      unrepliedCount: 0,
      processedCount: 0,
      sentCount: 0,
      draftCount: 0,
      needsReviewCount: 0,
      errorCount: 0,
      dailyUsedAfter: dailyUsed,
      dailyLimit: settings.daily_limit,
      summaryMessage: `Bugünkü limit (${settings.daily_limit}/${settings.daily_limit}) zaten doldu.`,
    });
  }

  // 3. OAuth & GoogleClient seçimi (gerçek API veya Mock)
  const { data: oauth } = await db.from('gbp_oauth').select('*').eq('id', 1).single();
  const accountId = oauth?.account_id || process.env.GBP_ACCOUNT_ID?.trim() || '';
  const locationId = oauth?.location_id || process.env.GBP_LOCATION_ID?.trim() || '';

  let client: GoogleReviewsClient;
  if (settings.use_mock) {
    client = new MockGoogleReviewsClient();
  } else {
    if (!oauth || oauth.status !== 'connected' || !accountId || !locationId) {
      return recordRunLog({
        status: 'disconnected',
        dryRun: settings.dry_run,
        usedMock: false,
        fetchedCount: 0,
        unrepliedCount: 0,
        processedCount: 0,
        sentCount: 0,
        draftCount: 0,
        needsReviewCount: 0,
        errorCount: 0,
        dailyUsedAfter: dailyUsed,
        dailyLimit: settings.daily_limit,
        summaryMessage: 'Google Business Profile bağlantısı veya konum seçimi tamamlanmamış.',
      });
    }
    client = new RealGoogleReviewsClient();
  }

  let allReviews: GbpReview[] = [];
  try {
    allReviews = await client.listReviews(accountId || 'mock', locationId || 'mock', 4);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Google yorumları çekilemedi.';
    if (err instanceof GoogleApiError && err.code === 'TOKEN_EXPIRED') {
      await db
        .from('gbp_oauth')
        .update({ status: 'expired', last_error: msg, updated_at: new Date().toISOString() })
        .eq('id', 1);
    }
    return recordRunLog({
      status: 'error',
      dryRun: settings.dry_run,
      usedMock: client.isMock,
      fetchedCount: 0,
      unrepliedCount: 0,
      processedCount: 0,
      sentCount: 0,
      draftCount: 0,
      needsReviewCount: 0,
      errorCount: 1,
      dailyUsedAfter: dailyUsed,
      dailyLimit: settings.daily_limit,
      summaryMessage: msg,
    });
  }

  // 4. Önceden gönderilmiş cevapların Google moderasyon durumunu güncelle
  const reviewById = new Map(allReviews.map((r) => [r.reviewId, r]));
  const { data: existingRows } = await db
    .from('gbp_review_replies')
    .select('review_id, status, generated_reply')
    .order('created_at', { ascending: false })
    .limit(500);

  const alreadyHandledIds = new Set<string>();
  const recentReplies: string[] = [];
  for (const row of (existingRows ?? []) as {
    review_id: string;
    status: string;
    generated_reply: string | null;
  }[]) {
    if (row.status !== 'error') {
      alreadyHandledIds.add(row.review_id);
    }
    if (row.generated_reply && recentReplies.length < 5) {
      recentReplies.push(row.generated_reply);
    }
    const live = reviewById.get(row.review_id);
    if (live && row.status === 'sent' && (live.replyState || live.policyViolation)) {
      await db
        .from('gbp_review_replies')
        .update({
          google_reply_state: live.replyState ?? null,
          policy_violation: live.policyViolation ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('review_id', row.review_id);
    }
  }

  const candidates = selectCandidateReviews(allReviews, {
    lookbackDays: settings.lookback_days,
    sortOrder: settings.sort_order,
    replyToStarOnly: settings.reply_to_star_only,
    alreadyHandledIds,
  });

  const generator: ReplyGenerator = createReplyGenerator(settings.reply_provider);
  let processedCount = 0;
  let sentCount = 0;
  let draftCount = 0;
  let needsReviewCount = 0;
  let errorCount = 0;

  for (const review of candidates) {
    // Atomik günlük kota kilidi (yarış koşulunda asla daily_limit'i aşmaz)
    const { data: claimRows } = await db.rpc('gbp_claim_daily_slot', {
      p_day: todayIstanbul,
      p_limit: settings.daily_limit,
    });
    const claim = Array.isArray(claimRows) ? (claimRows[0] as { claimed: boolean; new_count: number }) : null;
    if (!claim?.claimed) {
      dailyUsed = claim?.new_count ?? settings.daily_limit;
      break;
    }
    dailyUsed = claim.new_count;
    processedCount += 1;

    const detectedLang = detectReviewLanguage(review.comment);
    const firstName = extractReviewerFirstName(review.reviewerName);
    const excerpt = review.comment.trim().slice(0, 400);
    const suspicious = detectSuspiciousOrInjection(review.comment);

    try {
      const gen = await generator.generate({
        review,
        detectedLang,
        reviewerFirstName: firstName,
        settings,
        recentReplies,
      });

      const validation = validateGeneratedReply(gen.reply, {
        expectedLang: detectedLang,
        settings,
      });

      let status: GbpReplyStatus;
      let mode: GbpReplyMode = settings.dry_run ? 'dry_run' : 'auto';
      let sentAt: string | null = null;
      let googleReplyState: string | null = null;
      let policyViolation: string | null = null;
      let errorMessage: string | null = null;

      const decision = resolveReplyPublishDecision({
        starRating: review.starRating,
        suspicious,
        validation,
        dryRun: settings.dry_run,
        autoSendMinStars: settings.auto_send_min_stars,
      });

      if (decision.action === 'needs_review') {
        status = 'needs_review';
        errorMessage = decision.reason;
        needsReviewCount += 1;
      } else if (decision.action === 'draft') {
        status = 'draft';
        mode = settings.dry_run ? 'dry_run' : 'auto';
        draftCount += 1;
      } else {
        // Gönderimden önce çift kontrol: yorum hâlâ cevapsız mı?
        if (review.hasReply) {
          await db.rpc('gbp_release_daily_slot', { p_day: todayIstanbul });
          dailyUsed = Math.max(0, dailyUsed - 1);
          processedCount -= 1;
          continue;
        }
        const replyRes = await client.updateReply(review.reviewName, gen.reply);
        status = 'sent';
        mode = 'auto';
        sentAt = new Date().toISOString();
        googleReplyState = replyRes.replyState;
        policyViolation = replyRes.policyViolation ?? null;
        sentCount += 1;
      }

      recentReplies.unshift(gen.reply);

      await db.from('gbp_review_replies').upsert(
        {
          review_id: review.reviewId,
          review_name: review.reviewName,
          star_rating: review.starRating,
          detected_lang: detectedLang,
          reviewer_first_name: firstName,
          comment_excerpt: excerpt,
          review_create_time: review.createTime,
          generated_reply: gen.reply,
          status,
          mode,
          sent_at: sentAt,
          google_reply_state: googleReplyState,
          policy_violation: policyViolation,
          provider: gen.provider,
          model: gen.model,
          latency_ms: gen.latencyMs,
          error_message: errorMessage,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'review_id' },
      );
    } catch (err) {
      errorCount += 1;
      const errMsg = err instanceof Error ? err.message : 'Cevap üretme/gönderme hatası.';
      await db.from('gbp_review_replies').upsert(
        {
          review_id: review.reviewId,
          review_name: review.reviewName,
          star_rating: review.starRating,
          detected_lang: detectedLang,
          reviewer_first_name: firstName,
          comment_excerpt: excerpt,
          review_create_time: review.createTime,
          status: 'error',
          mode: settings.dry_run ? 'dry_run' : 'auto',
          error_message: errMsg,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'review_id' },
      );
      // Kalıcı hatada döngüyü kırmadan sıradaki yoruma geç
    }
  }

  // 5. Cron çalışmasında saklama süresi dolan eski kayıtları temizle
  if (params.triggerSource === 'cron') {
    await db.rpc('gbp_cleanup_expired', { p_retention_days: settings.retention_days });
  }

  const summaryMessage = settings.dry_run
    ? `DRY-RUN tamamlandı: ${candidates.length} cevapsız yorumdan ${processedCount} adet işlendi (${draftCount} taslak, ${needsReviewCount} inceleme gerekli). Hiçbir şey gönderilmedi.`
    : `Çalıştırma tamamlandı: ${processedCount} yorum işlendi (${sentCount} gönderildi, ${draftCount} taslak, ${needsReviewCount} inceleme gerekli, ${errorCount} hata).`;

  await writeGbpAudit({
    actorType: params.triggerSource === 'cron' ? 'cron' : 'admin',
    actorId: params.triggeredBy,
    action: 'bot_run_completed',
    details: {
      dry_run: settings.dry_run,
      used_mock: client.isMock,
      processed: processedCount,
      sent: sentCount,
      draft: draftCount,
      needs_review: needsReviewCount,
      errors: errorCount,
    },
  });

  return recordRunLog({
    status: errorCount > 0 && processedCount === errorCount ? 'error' : 'ok',
    dryRun: settings.dry_run,
    usedMock: client.isMock,
    fetchedCount: allReviews.length,
    unrepliedCount: candidates.length,
    processedCount,
    sentCount,
    draftCount,
    needsReviewCount,
    errorCount,
    dailyUsedAfter: dailyUsed,
    dailyLimit: settings.daily_limit,
    summaryMessage,
  });
}

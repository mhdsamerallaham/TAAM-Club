-- ============================================================================
-- TAAM Club — 009 Google Business Profile (GBP) Yorum Cevap Botu Modülü
-- SADECE EKLEMELİ (Additive) migration: mevcut tablolara DOKUNMAZ.
-- Tüm tablolarda RLS açıktır ve anon/public erişim SIFIRDIR; yalnızca sunucu
-- tarafındaki service_role üzerinden erişilir.
-- ============================================================================

-- ─── 1. BOT AYARLARI (Tek satır: id = 1) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.gbp_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  daily_limit INTEGER NOT NULL DEFAULT 10 CHECK (daily_limit >= 1 AND daily_limit <= 50),
  auto_send_min_stars SMALLINT NOT NULL DEFAULT 1 CHECK (auto_send_min_stars >= 1 AND auto_send_min_stars <= 6),
  dry_run BOOLEAN NOT NULL DEFAULT true,
  is_paused BOOLEAN NOT NULL DEFAULT false,
  use_mock BOOLEAN NOT NULL DEFAULT true,
  reply_to_star_only BOOLEAN NOT NULL DEFAULT true,
  lookback_days INTEGER NOT NULL DEFAULT 90 CHECK (lookback_days >= 1 AND lookback_days <= 365),
  sort_order TEXT NOT NULL DEFAULT 'newest' CHECK (sort_order IN ('newest', 'rating_desc', 'rating_asc')),
  retention_days INTEGER NOT NULL DEFAULT 180 CHECK (retention_days >= 30 AND retention_days <= 730),
  reply_provider TEXT NOT NULL DEFAULT 'gemini' CHECK (reply_provider IN ('gemini', 'claude')),
  brand_name TEXT NOT NULL DEFAULT 'TAAM Club',
  brand_intro TEXT NOT NULL DEFAULT 'İstanbul Gaziosmanpaşa''da Güzide Mertcan''ın gurme smash burger, çıtır tavuk ve taş fırın restoranı',
  brand_tone TEXT NOT NULL DEFAULT 'Sıcak, samimi, misafirperver ve profesyonel',
  signature TEXT NOT NULL DEFAULT 'TAAM Club Ekibi',
  contact_whatsapp TEXT NOT NULL DEFAULT '0539 389 15 37',
  contact_email TEXT NOT NULL DEFAULT 'info@taamclub.com',
  allow_complimentary_invite BOOLEAN NOT NULL DEFAULT true,
  use_reviewer_first_name BOOLEAN NOT NULL DEFAULT true,
  languages TEXT[] NOT NULL DEFAULT ARRAY['tr', 'en', 'ar'],
  forbidden_phrases TEXT[] NOT NULL DEFAULT ARRAY['indirim', 'tazminat', 'para iadesi', 'bedava', 'ücretsiz ürün'],
  example_replies JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.gbp_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ─── 2. GOOGLE OAUTH BAĞLANTISI (Tek satır: id = 1, AES-256-GCM Şifreli) ─────
CREATE TABLE IF NOT EXISTS public.gbp_oauth (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  status TEXT NOT NULL DEFAULT 'disconnected' CHECK (status IN ('disconnected', 'connected', 'expired', 'error')),
  connected_email TEXT,
  access_token_enc TEXT,
  refresh_token_enc TEXT,
  token_expires_at TIMESTAMPTZ,
  scope TEXT,
  account_id TEXT,
  location_id TEXT,
  location_title TEXT,
  oauth_state_hash TEXT,
  oauth_state_expires_at TIMESTAMPTZ,
  last_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.gbp_oauth (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ─── 3. YORUM CEVAP KAYITLARI (gbp_review_replies) ───────────────────────────
CREATE TABLE IF NOT EXISTS public.gbp_review_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id TEXT NOT NULL UNIQUE,
  review_name TEXT,
  star_rating SMALLINT NOT NULL CHECK (star_rating >= 1 AND star_rating <= 5),
  detected_lang TEXT NOT NULL DEFAULT 'tr',
  reviewer_first_name TEXT,
  comment_excerpt TEXT,
  review_create_time TIMESTAMPTZ,
  generated_reply TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'approved', 'sent', 'rejected', 'error', 'needs_review')
  ),
  mode TEXT NOT NULL DEFAULT 'dry_run' CHECK (mode IN ('auto', 'manual', 'dry_run')),
  sent_at TIMESTAMPTZ,
  google_reply_state TEXT,
  policy_violation TEXT,
  provider TEXT,
  model TEXT,
  latency_ms INTEGER,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gbp_review_replies_status ON public.gbp_review_replies(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gbp_review_replies_created ON public.gbp_review_replies(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gbp_review_replies_sent_at ON public.gbp_review_replies(sent_at DESC);

-- ─── 4. GÜNLÜK ATOMİK SAYAÇ (gbp_daily_counter) ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.gbp_daily_counter (
  day_istanbul DATE PRIMARY KEY,
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Atomik günlük kota alma (yarış koşulunda asla p_limit'i aşmaz)
CREATE OR REPLACE FUNCTION public.gbp_claim_daily_slot(
  p_day DATE,
  p_limit INTEGER
)
RETURNS TABLE(claimed BOOLEAN, new_count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  INSERT INTO public.gbp_daily_counter (day_istanbul, used_count, updated_at)
  VALUES (p_day, 0, now())
  ON CONFLICT (day_istanbul) DO NOTHING;

  UPDATE public.gbp_daily_counter
  SET used_count = used_count + 1,
      updated_at = now()
  WHERE day_istanbul = p_day
    AND used_count < p_limit
  RETURNING used_count INTO v_count;

  IF v_count IS NOT NULL THEN
    RETURN QUERY SELECT true, v_count;
  ELSE
    SELECT used_count INTO v_count FROM public.gbp_daily_counter WHERE day_istanbul = p_day;
    RETURN QUERY SELECT false, COALESCE(v_count, p_limit);
  END IF;
END;
$$;

-- Hata durumunda slot iadesi
CREATE OR REPLACE FUNCTION public.gbp_release_daily_slot(
  p_day DATE
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.gbp_daily_counter
  SET used_count = GREATEST(0, used_count - 1),
      updated_at = now()
  WHERE day_istanbul = p_day;
END;
$$;

-- ─── 5. ÇALIŞTIRMA LOGLARI (gbp_run_logs) ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.gbp_run_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trigger_source TEXT NOT NULL CHECK (trigger_source IN ('cron', 'manual')),
  triggered_by TEXT NOT NULL,
  dry_run BOOLEAN NOT NULL DEFAULT true,
  used_mock BOOLEAN NOT NULL DEFAULT false,
  fetched_count INTEGER NOT NULL DEFAULT 0,
  unreplied_count INTEGER NOT NULL DEFAULT 0,
  processed_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  draft_count INTEGER NOT NULL DEFAULT 0,
  needs_review_count INTEGER NOT NULL DEFAULT 0,
  error_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ok' CHECK (status IN ('ok', 'paused', 'disconnected', 'limit_reached', 'error')),
  summary_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gbp_run_logs_started ON public.gbp_run_logs(started_at DESC);

-- ─── 6. DENETİM KAYITLARI (gbp_audit_logs) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.gbp_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'cron', 'system')),
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gbp_audit_logs_created ON public.gbp_audit_logs(created_at DESC);

-- ─── 7. SAKLAMA SÜRESİ TEMİZLİK FONKSİYONU ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.gbp_cleanup_expired(p_retention_days INTEGER DEFAULT 180)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  DELETE FROM public.gbp_review_replies
  WHERE created_at < now() - make_interval(days => GREATEST(30, p_retention_days));
  GET DIAGNOSTICS v_deleted = ROW_COUNT;

  DELETE FROM public.gbp_run_logs
  WHERE started_at < now() - make_interval(days => GREATEST(30, p_retention_days));

  DELETE FROM public.gbp_daily_counter
  WHERE day_istanbul < (CURRENT_DATE - GREATEST(30, p_retention_days));

  RETURN v_deleted;
END;
$$;

-- ─── 8. ROW LEVEL SECURITY (RLS) — ANON/PUBLIC ERİŞİM SIFIR ──────────────────
ALTER TABLE public.gbp_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_oauth ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_review_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_daily_counter ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_run_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gbp_audit_logs ENABLE ROW LEVEL SECURITY;

-- RPC fonksiyonlarını anon/authenticated rollerine kapat, yalnızca service_role çalıştırsın
REVOKE ALL ON FUNCTION public.gbp_claim_daily_slot(DATE, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gbp_release_daily_slot(DATE) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.gbp_cleanup_expired(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gbp_claim_daily_slot(DATE, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.gbp_release_daily_slot(DATE) TO service_role;
GRANT EXECUTE ON FUNCTION public.gbp_cleanup_expired(INTEGER) TO service_role;

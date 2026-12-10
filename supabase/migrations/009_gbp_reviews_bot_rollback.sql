-- ============================================================================
-- TAAM Club — 009 Google Business Profile (GBP) Yorum Cevap Botu ROLLBACK
-- Yalnızca 009 migration ile eklenen gbp_* nesnelerini kaldırır.
-- Mevcut site, rezervasyon ve personel tablolarına DOKUNMAZ.
-- ============================================================================

DROP FUNCTION IF EXISTS public.gbp_cleanup_expired(INTEGER);
DROP FUNCTION IF EXISTS public.gbp_release_daily_slot(DATE);
DROP FUNCTION IF EXISTS public.gbp_claim_daily_slot(DATE, INTEGER);

DROP TABLE IF EXISTS public.gbp_audit_logs;
DROP TABLE IF EXISTS public.gbp_run_logs;
DROP TABLE IF EXISTS public.gbp_daily_counter;
DROP TABLE IF EXISTS public.gbp_review_replies;
DROP TABLE IF EXISTS public.gbp_oauth;
DROP TABLE IF EXISTS public.gbp_settings;

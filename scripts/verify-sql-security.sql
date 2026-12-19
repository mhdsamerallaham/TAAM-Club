-- ============================================================================
-- TAAM CLUB — SQL FONKSİYON YETKİ DOĞRULAMA SORGUSU
-- ============================================================================
-- 012_security_hardening_2.sql çalıştırıldıktan sonra Supabase SQL Editor'de
-- çalıştırın.
--
-- BEKLENEN SONUÇ:
--   1. Sorgu (anon'a açık SECURITY DEFINER ihlalleri): 0 satır dönmelidir.
--   2. Sorgu (authenticated'a açık staff_*/gbp_* ihlalleri): 0 satır dönmelidir.
--   3. Sorgu (is_taam_admin tanımı): 'info@taamclub.com' içermemelidir.
-- ============================================================================

-- 1) Bilinçli izin verilen 4 fonksiyon DIŞINDA anon'un EXECUTE yetkisi olan SECURITY DEFINER fonksiyonlar
--    (0 satır beklenir!)
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_exec,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_can_exec,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_can_exec
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = true
  AND has_function_privilege('anon', p.oid, 'EXECUTE') = true
  AND p.proname NOT IN (
    'create_reservation_safe',
    'lookup_reservation_by_code',
    'join_reservation_waitlist',
    'get_public_reservation_availability'
  )
ORDER BY p.proname;

-- 2) staff_* veya gbp_* SECURITY DEFINER fonksiyonlarında PUBLIC/anon/authenticated yetkisi kalanlar
--    (0 satır beklenir!)
SELECT
  p.proname AS function_name,
  pg_get_function_identity_arguments(p.oid) AS args,
  has_function_privilege('public', p.oid, 'EXECUTE') AS public_can_exec,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_exec,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_can_exec
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.prosecdef = true
  AND (p.proname LIKE 'staff_%' OR p.proname LIKE 'gbp_%')
  AND (
    has_function_privilege('public', p.oid, 'EXECUTE')
    OR has_function_privilege('anon', p.oid, 'EXECUTE')
    OR has_function_privilege('authenticated', p.oid, 'EXECUTE')
  )
ORDER BY p.proname;

-- 3) is_taam_admin() fonksiyonunda e-posta fallback kalmadığının kontrolü
--    (has_email_fallback = false beklenir!)
SELECT
  p.proname,
  (pg_get_functiondef(p.oid) ILIKE '%info@taamclub.com%') AS has_email_fallback,
  (pg_get_functiondef(p.oid) ILIKE '%app_metadata%') AS checks_app_metadata
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname = 'is_taam_admin';

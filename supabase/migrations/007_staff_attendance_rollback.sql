-- ============================================================================
-- TAAM Club — 007_staff_attendance.sql GERİ ALMA (ROLLBACK) SCRIPT'İ
-- UYARI: Sadece `staff_` önekli yeni tabloları, fonksiyonları ve sequence'i kaldırır.
--        Mevcut site tablolarına (categories, products, reservations vb.) DOKUNMAZ.
--        Canlıda çalıştırmadan önce mutlaka tam veritabanı yedeği alın!
-- ============================================================================

DROP FUNCTION IF EXISTS public.staff_cleanup_expired();
DROP FUNCTION IF EXISTS public.staff_check_rate_limit(TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.staff_delete_employee_account(UUID, TEXT);
DROP FUNCTION IF EXISTS public.staff_consume_qr_and_record(TEXT, UUID, TEXT);
DROP FUNCTION IF EXISTS public.staff_approve_employee(UUID, UUID, UUID);

DROP TRIGGER IF EXISTS trg_staff_employees_immutable_personel_no ON public.staff_employees;
DROP FUNCTION IF EXISTS public.staff_prevent_personel_no_mutation();

DROP TABLE IF EXISTS public.staff_rate_limits;
DROP TABLE IF EXISTS public.staff_settings;
DROP TABLE IF EXISTS public.staff_audit_logs;
DROP TABLE IF EXISTS public.staff_attendance_logs;
DROP TABLE IF EXISTS public.staff_qr_tokens;
DROP TABLE IF EXISTS public.staff_kiosk_sessions;
DROP TABLE IF EXISTS public.staff_consents;
DROP TABLE IF EXISTS public.staff_consent_documents;
DROP TABLE IF EXISTS public.staff_password_resets;
DROP TABLE IF EXISTS public.staff_sessions;
DROP TABLE IF EXISTS public.staff_employees;
DROP TABLE IF EXISTS public.staff_shifts;
DROP TABLE IF EXISTS public.staff_positions;

DROP SEQUENCE IF EXISTS public.staff_personel_no_seq;

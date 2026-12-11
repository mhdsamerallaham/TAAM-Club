-- ============================================================================
-- TAAM Club — 010 Sabit Giriş Saatleri & İzinli Günler ROLLBACK
-- Yalnızca 010 migration'ın eklediği tabloları kaldırır.
-- Mevcut staff_employees, staff_attendance_logs ve staff_shifts verileri KORUNUR.
-- ============================================================================

DROP TABLE IF EXISTS public.staff_leave_days;
DROP TABLE IF EXISTS public.staff_employment_periods;
DROP TABLE IF EXISTS public.staff_slot_configs;

-- ============================================================================
-- TAAM Club — 010 Sabit Giriş Saatleri (10:00 / 12:00 / 14:00) & Kalıcı İzinli Günler
-- SADECE EKLEMELİ (Additive) migration:
-- - staff_attendance_logs ham kayıtlarına DOKUNULMAZ.
-- - staff_shifts, staff_weekly_schedules ve staff_employees.shift_id DROP/RENAME EDİLMEZ
--   (geriye dönük uyumluluk için deprecated olarak bırakılır).
-- - Tüm yeni tablolarda RLS açıktır ve anon/public erişim SIFIRDIR (yalnızca service_role).
-- ============================================================================

-- ─── 1. ESKİ VARDİYA ALANLARINI DEPRECATED İŞARETLE (DROP YOK) ──────────────
ALTER TABLE public.staff_employees
  ALTER COLUMN shift_id DROP NOT NULL;

COMMENT ON COLUMN public.staff_employees.shift_id IS
  'DEPRECATED (010): Vardiya ataması kaldırıldı; sabit giriş saatleri (staff_slot_configs) kullanılıyor.';
COMMENT ON TABLE public.staff_shifts IS
  'DEPRECATED (010): Sabit giriş saatleri modeline geçildi; geriye dönük uyumluluk için korunur.';

-- ─── 2. SÜRÜMLÜ SABİT GİRİŞ SAATLERİ & HESAP YAPILANDIRMASI ──────────────────
CREATE TABLE IF NOT EXISTS public.staff_slot_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  effective_from DATE NOT NULL UNIQUE,
  entry_slots TEXT[] NOT NULL DEFAULT ARRAY['10:00', '12:00', '14:00'],
  slot_window_minutes INTEGER NOT NULL DEFAULT 60 CHECK (slot_window_minutes >= 15 AND slot_window_minutes <= 180),
  daily_standard_hours NUMERIC(4, 2) NOT NULL DEFAULT 8.00 CHECK (daily_standard_hours >= 1 AND daily_standard_hours <= 16),
  late_tolerance_minutes INTEGER NOT NULL DEFAULT 0 CHECK (late_tolerance_minutes >= 0 AND late_tolerance_minutes <= 60),
  late_start_mode TEXT NOT NULL DEFAULT 'actual' CHECK (late_start_mode IN ('actual', 'slot')),
  early_before_first_slot_to_first BOOLEAN NOT NULL DEFAULT true,
  leave_cutoff_time TEXT NOT NULL DEFAULT '16:00' CHECK (leave_cutoff_time ~ '^\d{2}:\d{2}$'),
  after_cutoff_checkin_mode TEXT NOT NULL DEFAULT 'accept_flagged' CHECK (
    after_cutoff_checkin_mode IN ('accept_flagged', 'reject')
  ),
  closed_weekdays SMALLINT[] NOT NULL DEFAULT ARRAY[]::SMALLINT[],
  weekly_target_hours NUMERIC(4, 1) NOT NULL DEFAULT 45.0 CHECK (weekly_target_hours >= 1 AND weekly_target_hours <= 84),
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_slot_configs_effective
  ON public.staff_slot_configs(effective_from DESC);

-- Varsayılan ilk sürüm (mevcut tüm deneme kayıtlarını kapsar)
INSERT INTO public.staff_slot_configs (
  effective_from,
  entry_slots,
  slot_window_minutes,
  daily_standard_hours,
  late_tolerance_minutes,
  late_start_mode,
  early_before_first_slot_to_first,
  leave_cutoff_time,
  after_cutoff_checkin_mode,
  closed_weekdays,
  weekly_target_hours,
  created_by
)
VALUES (
  DATE '2020-01-01',
  ARRAY['10:00', '12:00', '14:00'],
  60,
  8.00,
  0,
  'actual',
  true,
  '16:00',
  'accept_flagged',
  ARRAY[]::SMALLINT[],
  45.0,
  'system:migration_010'
)
ON CONFLICT (effective_from) DO NOTHING;

-- ─── 3. İSTİHDAM / AKTİFLİK DÖNEMLERİ (staff_employment_periods) ─────────────
-- İzinli günler yalnızca personelin aktif olduğu dönemlerde hesaplanır.
CREATE TABLE IF NOT EXISTS public.staff_employment_periods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.staff_employees(id) ON DELETE CASCADE,
  active_from DATE NOT NULL,
  active_to DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (active_to IS NULL OR active_to >= active_from)
);

CREATE INDEX IF NOT EXISTS idx_staff_employment_periods_emp
  ON public.staff_employment_periods(employee_id, active_from DESC);

-- Mevcut aktif personeller için yalnızca yeni tabloya idempotent backfill
INSERT INTO public.staff_employment_periods (employee_id, active_from, active_to)
SELECT
  e.id,
  COALESCE(
    (e.approved_at AT TIME ZONE 'Europe/Istanbul')::date,
    (e.created_at AT TIME ZONE 'Europe/Istanbul')::date
  ),
  NULL
FROM public.staff_employees e
WHERE e.status = 'active'
  AND NOT EXISTS (
    SELECT 1 FROM public.staff_employment_periods p WHERE p.employee_id = e.id
  );

-- ─── 4. KALICI İZİNLİ GÜN KAYITLARI (staff_leave_days) ───────────────────────
CREATE TABLE IF NOT EXISTS public.staff_leave_days (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.staff_employees(id) ON DELETE CASCADE,
  leave_date DATE NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT NOT NULL DEFAULT 'auto' CHECK (source IN ('auto', 'manual')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  revoked_at TIMESTAMPTZ,
  revoked_reason TEXT,
  cutoff_used TEXT NOT NULL DEFAULT '16:00',
  UNIQUE (employee_id, leave_date)
);

CREATE INDEX IF NOT EXISTS idx_staff_leave_days_date
  ON public.staff_leave_days(leave_date DESC, status);
CREATE INDEX IF NOT EXISTS idx_staff_leave_days_emp_date
  ON public.staff_leave_days(employee_id, leave_date DESC);

-- ─── 5. KVKK HESAP SİLME RPC GÜNCELLEMESİ ────────────────────────────────────
-- Hesap silme/anonimleştirme işleminde izinli günler ve istihdam dönemleri
-- kişisel veri sayıldığı için her iki retention modunda da kalıcı olarak silinir.
CREATE OR REPLACE FUNCTION public.staff_delete_employee_account(
  p_employee_id UUID,
  p_retention_mode TEXT DEFAULT 'anonymize'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.staff_employees WHERE id = p_employee_id) THEN
    RETURN false;
  END IF;

  -- QR tokenlarındaki isim snapshot'ını temizle
  UPDATE public.staff_qr_tokens
  SET display_name_snapshot = NULL,
      used_by_employee_id = NULL
  WHERE used_by_employee_id = p_employee_id;

  IF p_retention_mode = 'delete' THEN
    DELETE FROM public.staff_attendance_logs WHERE employee_id = p_employee_id;
  ELSE
    UPDATE public.staff_attendance_logs
    SET employee_id = NULL
    WHERE employee_id = p_employee_id;
  END IF;

  -- KVKK: İzinli günler ve istihdam dönemleri her iki modda da kalıcı silinir
  DELETE FROM public.staff_leave_days WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_employment_periods WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_sessions WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_password_resets WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_consents WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_employees WHERE id = p_employee_id;

  RETURN true;
END;
$$;

-- ─── 6. ROW LEVEL SECURITY (RLS) — ANON/PUBLIC ERİŞİM SIFIR ──────────────────
ALTER TABLE public.staff_slot_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_employment_periods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_leave_days ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- TAAM Club — Haftalık Şift Oluşturucu Migration (008)
-- Sadece EKLEMELİ (additive) migration'dır. Mevcut tablolara dokunmaz.
-- Her hafta (week_start_date = Pazartesi) ayrı kayıt olarak tutulur; yönetici
-- geçmiş haftalara dönebilir ve her günün Sabah/Akşam vardiyasına göre
-- geç kalma & fazla mesai otomatik hesaplanır.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.staff_weekly_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  week_start_date DATE NOT NULL, -- O haftanın Pazartesi tarihi (YYYY-MM-DD)
  employee_id UUID NOT NULL REFERENCES public.staff_employees(id) ON DELETE CASCADE,
  work_date DATE NOT NULL, -- İlgili gün (Pzt..Paz)
  shift_id UUID REFERENCES public.staff_shifts(id) ON DELETE SET NULL,
  is_off_day BOOLEAN NOT NULL DEFAULT false, -- Haftalık izin günü
  note TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (employee_id, work_date)
);

CREATE INDEX IF NOT EXISTS idx_staff_weekly_schedules_week
  ON public.staff_weekly_schedules(week_start_date, employee_id);

CREATE INDEX IF NOT EXISTS idx_staff_weekly_schedules_emp_date
  ON public.staff_weekly_schedules(employee_id, work_date);

-- RLS açık; anon/public erişim SIFIR (yalnızca sunucu service_role erişir)
ALTER TABLE public.staff_weekly_schedules ENABLE ROW LEVEL SECURITY;

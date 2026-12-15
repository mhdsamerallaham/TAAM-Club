-- 011_franchise_applications.sql
-- TAAM Club Franchise & İş Birliği Başvuruları Tablosu (Eklemeli / Additive)
-- RLS açık, anon/public erişim kapalı; yalnızca sunucu tarafı service_role erişir.

CREATE TABLE IF NOT EXISTS public.franchise_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  city TEXT NOT NULL,
  district TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'in_review', 'approved', 'rejected')),
  admin_notes TEXT,
  source_ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_franchise_applications_status
  ON public.franchise_applications (status);

CREATE INDEX IF NOT EXISTS idx_franchise_applications_created_at
  ON public.franchise_applications (created_at DESC);

ALTER TABLE public.franchise_applications ENABLE ROW LEVEL SECURITY;

-- Güvenlik: Anon ve authenticated doğrudan erişim kapalıdır; sadece sunucu tarafı service_role erişir.
REVOKE ALL ON public.franchise_applications FROM anon, authenticated;

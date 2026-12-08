-- ============================================================================
-- TAAM Club — QR Tabanlı Personel Giriş-Çıkış (Mesai Takip) Modülü
-- Migration: 007_staff_attendance.sql
--
-- ÖNEMLİ KURALLAR:
--  * Sadece EKLEMELİ (additive) migration'dır. Mevcut tablolara dokunmaz.
--  * Tüm yeni tablolar `staff_` önekiyle oluşturulur.
--  * Tüm `staff_` tablolarında RLS aktiftir; anon/authenticated erişimi SIFIRDIR.
--    Tüm veri erişimi yalnızca sunucu tarafı (Vercel Functions) `service_role`
--    üzerinden, sunucu tarafı yetki doğrulaması sonrası yapılır.
--  * Geri alma için: supabase/migrations/007_staff_attendance_rollback.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── 1. POZİSYONLAR (staff_positions) ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── 2. VARDİYA TANIMLARI (staff_shifts) ─────────────────────────────────────
-- NOT: start_time ve end_time opsiyoneldir (NULL bırakılabilir - esnek vardiya).
--      Varsayılan haftalık hedef 48 saattir; yönetici panelinden değiştirilebilir.
CREATE TABLE IF NOT EXISTS public.staff_shifts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  start_time TIME,
  end_time TIME,
  late_tolerance_min INTEGER NOT NULL DEFAULT 10 CHECK (late_tolerance_min >= 0 AND late_tolerance_min <= 120),
  weekly_target_hours NUMERIC(5,2) NOT NULL DEFAULT 48.00 CHECK (weekly_target_hours > 0 AND weekly_target_hours <= 80),
  weekly_off_day SMALLINT NOT NULL DEFAULT 0 CHECK (weekly_off_day >= 0 AND weekly_off_day <= 6), -- 0=Pazar, 1=Pzt..6=Cmt
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── 3. SİCİL NO SEQUENCE (P-0001, P-0002...) ────────────────────────────────
CREATE SEQUENCE IF NOT EXISTS public.staff_personel_no_seq
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

-- ─── 4. PERSONEL TABLOSU (staff_employees) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personel_no TEXT UNIQUE, -- Yönetici onayladığında otomatik atanır (P-0001); değişmez
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  phone TEXT NOT NULL UNIQUE, -- Normalize TR telefon (örn. +905XXXXXXXXX)
  email TEXT UNIQUE, -- Yeni kayıtlarda zorunlu; şifre sıfırlama OTP'si için
  password_hash TEXT NOT NULL, -- scrypt:<salt_hex>:<hash_hex>
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'inactive')),
  shift_id UUID REFERENCES public.staff_shifts(id) ON DELETE SET NULL,
  position_id UUID REFERENCES public.staff_positions(id) ON DELETE SET NULL,
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_employees_status ON public.staff_employees(status);
CREATE INDEX IF NOT EXISTS idx_staff_employees_personel_no ON public.staff_employees(personel_no);
CREATE INDEX IF NOT EXISTS idx_staff_employees_position_id ON public.staff_employees(position_id);

-- Sicil numarası (personel_no) bir kez atandıktan sonra ASLA değiştirilemez
CREATE OR REPLACE FUNCTION public.staff_prevent_personel_no_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.personel_no IS NOT NULL AND NEW.personel_no IS DISTINCT FROM OLD.personel_no THEN
    RAISE EXCEPTION 'personel_no atandıktan sonra değiştirilemez (% -> %)', OLD.personel_no, NEW.personel_no;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_employees_immutable_personel_no ON public.staff_employees;
CREATE TRIGGER trg_staff_employees_immutable_personel_no
  BEFORE UPDATE ON public.staff_employees
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_prevent_personel_no_mutation();

-- ─── 5. PERSONEL OTURUMLARI (staff_sessions) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.staff_employees(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  ip TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_sessions_employee ON public.staff_sessions(employee_id);
CREATE INDEX IF NOT EXISTS idx_staff_sessions_expires ON public.staff_sessions(expires_at);

-- ─── 6. ŞİFRE SIFIRLAMA OTP KODLARI (staff_password_resets) ──────────────────
CREATE TABLE IF NOT EXISTS public.staff_password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.staff_employees(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL, -- SHA-256/HMAC hash (açık kod asla saklanmaz)
  expires_at TIMESTAMPTZ NOT NULL, -- Varsayılan 10 dk
  attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ, -- 5 yanlış denemede kilit
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_password_resets_employee ON public.staff_password_resets(employee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_password_resets_expires ON public.staff_password_resets(expires_at);

-- ─── 7. KVKK & SÖZLEŞME DOKÜMANLARI (staff_consent_documents) ───────────────
CREATE TABLE IF NOT EXISTS public.staff_consent_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_type TEXT NOT NULL CHECK (document_type IN ('kvkk_aydinlatma', 'personel_sozlesme')),
  version TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (document_type, version)
);

-- ─── 8. PERSONEL ONAY KAYITLARI (staff_consents) ─────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.staff_employees(id) ON DELETE CASCADE,
  document_type TEXT NOT NULL CHECK (document_type IN ('kvkk_aydinlatma', 'personel_sozlesme')),
  version TEXT NOT NULL,
  accepted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip TEXT,
  user_agent TEXT
);

CREATE INDEX IF NOT EXISTS idx_staff_consents_employee ON public.staff_consents(employee_id, document_type, accepted_at DESC);

-- ─── 9. KİOSK OTURUMLARI (staff_kiosk_sessions) ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_kiosk_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  device_label TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_staff_kiosk_sessions_active ON public.staff_kiosk_sessions(revoked_at) WHERE revoked_at IS NULL;

-- ─── 10. TEK KULLANIMLIK QR TOKENLARI (staff_qr_tokens) ─────────────────────
CREATE TABLE IF NOT EXISTS public.staff_qr_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  action_type TEXT NOT NULL CHECK (action_type IN ('in', 'out')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  used_by_employee_id UUID REFERENCES public.staff_employees(id) ON DELETE SET NULL,
  display_name_snapshot TEXT, -- Kiosk 5 sn karşılama mesajı için; hesap silinince temizlenir
  completed_at_utc TIMESTAMPTZ,
  kiosk_session_id UUID NOT NULL REFERENCES public.staff_kiosk_sessions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_qr_tokens_expires ON public.staff_qr_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_staff_qr_tokens_kiosk ON public.staff_qr_tokens(kiosk_session_id, created_at DESC);

-- ─── 11. MESAİ KAYITLARI (staff_attendance_logs) ─────────────────────────────
-- NOT: Anonimleştirme modunda employee_id NULL yapılır; personel_no ve pozisyon
--      bu tabloda TUTULMAZ, böylece anonim kayıtlar hiçbir kişiye bağlanamaz.
CREATE TABLE IF NOT EXISTS public.staff_attendance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID REFERENCES public.staff_employees(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('in', 'out')),
  at_utc TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT NOT NULL DEFAULT 'qr' CHECK (source IN ('qr', 'admin_manual')),
  token_id UUID REFERENCES public.staff_qr_tokens(id) ON DELETE SET NULL,
  edited_by TEXT,
  edit_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_attendance_employee_at ON public.staff_attendance_logs(employee_id, at_utc DESC);
CREATE INDEX IF NOT EXISTS idx_staff_attendance_at_utc ON public.staff_attendance_logs(at_utc DESC);

-- ─── 12. DENETİM KAYITLARI (staff_audit_logs) ────────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('admin', 'employee', 'kiosk', 'system')),
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT,
  details_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_audit_logs_created ON public.staff_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_audit_logs_action ON public.staff_audit_logs(action, created_at DESC);

-- ─── 13. AYARLAR (staff_settings) ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.staff_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── 14. DAĞITIK RATE LIMIT TABLOSU (staff_rate_limits) ──────────────────────
CREATE TABLE IF NOT EXISTS public.staff_rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 1,
  reset_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_staff_rate_limits_reset ON public.staff_rate_limits(reset_at);

-- ─── 15. RLS — TÜM staff_ TABLOLARINDA SIFIR ANON / PUBLIC ERİŞİM ───────────
ALTER TABLE public.staff_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_password_resets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_consent_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_kiosk_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_qr_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_rate_limits ENABLE ROW LEVEL SECURITY;

-- Bilinçli olarak anon/authenticated için hiçbir policy eklenmez.
-- Postgres varsayılanı: RLS açık + policy yok = tüm client/anon erişimleri RED.
-- Yalnızca sunucudaki service_role (RLS bypass) erişebilir.

-- ─── 16. ATOMİK RPC FONKSİYONLARI ────────────────────────────────────────────

-- 16a) Personel Onaylama ve Otomatik Değişmez Sicil No (P-0001...) Üretimi
CREATE OR REPLACE FUNCTION public.staff_approve_employee(
  p_employee_id UUID,
  p_shift_id UUID DEFAULT NULL,
  p_position_id UUID DEFAULT NULL
)
RETURNS TABLE (
  employee_id UUID,
  personel_no TEXT,
  status TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_emp public.staff_employees%ROWTYPE;
  v_new_no TEXT;
  v_default_shift UUID;
BEGIN
  SELECT * INTO v_emp
  FROM public.staff_employees
  WHERE id = p_employee_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PERSONEL_NOT_FOUND';
  END IF;

  IF v_emp.personel_no IS NULL THEN
    v_new_no := 'P-' || lpad(nextval('public.staff_personel_no_seq')::text, 4, '0');
  ELSE
    v_new_no := v_emp.personel_no;
  END IF;

  IF p_shift_id IS NULL AND v_emp.shift_id IS NULL THEN
    SELECT id INTO v_default_shift
    FROM public.staff_shifts
    ORDER BY is_default DESC, created_at ASC
    LIMIT 1;
  ELSE
    v_default_shift := COALESCE(p_shift_id, v_emp.shift_id);
  END IF;

  UPDATE public.staff_employees
  SET
    personel_no = v_new_no,
    status = 'active',
    approved_at = COALESCE(approved_at, now()),
    shift_id = v_default_shift,
    position_id = COALESCE(p_position_id, position_id)
  WHERE id = p_employee_id;

  RETURN QUERY SELECT p_employee_id, v_new_no, 'active'::TEXT;
END;
$$;

-- 16b) Atomik QR Token Tüketimi + Mesai Kaydı (Yarış Koşuluna Tam Korumalı)
CREATE OR REPLACE FUNCTION public.staff_consume_qr_and_record(
  p_token_hash TEXT,
  p_employee_id UUID,
  p_display_name TEXT
)
RETURNS TABLE (
  ok BOOLEAN,
  error_code TEXT,
  attendance_id UUID,
  action_type TEXT,
  recorded_at_utc TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_token public.staff_qr_tokens%ROWTYPE;
  v_emp public.staff_employees%ROWTYPE;
  v_last_type TEXT;
  v_now TIMESTAMPTZ := now();
  v_att_id UUID;
BEGIN
  -- 1. QR token satırını kilitle
  SELECT * INTO v_token
  FROM public.staff_qr_tokens
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'TOKEN_INVALID'::TEXT, NULL::UUID, NULL::TEXT, v_now;
    RETURN;
  END IF;

  IF v_token.used_at IS NOT NULL THEN
    RETURN QUERY SELECT false, 'TOKEN_ALREADY_USED'::TEXT, NULL::UUID, v_token.action_type, v_now;
    RETURN;
  END IF;

  IF v_token.expires_at < v_now THEN
    RETURN QUERY SELECT false, 'TOKEN_EXPIRED'::TEXT, NULL::UUID, v_token.action_type, v_now;
    RETURN;
  END IF;

  -- 2. Personel satırını kilitle (aynı personelin eşzamanlı çift isteğini engeller)
  SELECT * INTO v_emp
  FROM public.staff_employees
  WHERE id = p_employee_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'EMPLOYEE_NOT_FOUND'::TEXT, NULL::UUID, v_token.action_type, v_now;
    RETURN;
  END IF;

  IF v_emp.status <> 'active' THEN
    RETURN QUERY SELECT false, 'EMPLOYEE_NOT_ACTIVE'::TEXT, NULL::UUID, v_token.action_type, v_now;
    RETURN;
  END IF;

  -- 3. Mantık kontrolü: açık giriş varken tekrar giriş / girişsiz çıkış reddedilir
  SELECT type INTO v_last_type
  FROM public.staff_attendance_logs
  WHERE employee_id = p_employee_id
  ORDER BY at_utc DESC, created_at DESC
  LIMIT 1;

  IF v_token.action_type = 'in' AND v_last_type = 'in' THEN
    RETURN QUERY SELECT false, 'ALREADY_CLOCKED_IN'::TEXT, NULL::UUID, 'in'::TEXT, v_now;
    RETURN;
  END IF;

  IF v_token.action_type = 'out' AND (v_last_type IS NULL OR v_last_type = 'out') THEN
    RETURN QUERY SELECT false, 'NOT_CLOCKED_IN'::TEXT, NULL::UUID, 'out'::TEXT, v_now;
    RETURN;
  END IF;

  -- 4. Token'ı tüket ve mesai kaydını atomik olarak yaz
  UPDATE public.staff_qr_tokens
  SET
    used_at = v_now,
    used_by_employee_id = p_employee_id,
    display_name_snapshot = p_display_name,
    completed_at_utc = v_now
  WHERE id = v_token.id;

  INSERT INTO public.staff_attendance_logs (employee_id, type, at_utc, source, token_id)
  VALUES (p_employee_id, v_token.action_type, v_now, 'qr', v_token.id)
  RETURNING id INTO v_att_id;

  RETURN QUERY SELECT true, NULL::TEXT, v_att_id, v_token.action_type, v_now;
END;
$$;

-- 16c) Atomik Hesap Silme / Anonimleştirme (Tek Transaction)
CREATE OR REPLACE FUNCTION public.staff_delete_employee_account(
  p_employee_id UUID,
  p_retention_mode TEXT DEFAULT 'anonymize'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mode TEXT := lower(COALESCE(p_retention_mode, 'anonymize'));
BEGIN
  IF v_mode NOT IN ('anonymize', 'delete') THEN
    RAISE EXCEPTION 'Geçersiz retention modu: %', v_mode;
  END IF;

  -- Kiosk QR snapshot'larındaki ad-soyad ve kullanıcı bağını temizle
  UPDATE public.staff_qr_tokens
  SET
    used_by_employee_id = NULL,
    display_name_snapshot = NULL
  WHERE used_by_employee_id = p_employee_id;

  -- Mesai kayıtları politikası
  IF v_mode = 'delete' THEN
    DELETE FROM public.staff_attendance_logs WHERE employee_id = p_employee_id;
  ELSE
    -- Anonimleştirme: yalnızca kişi bağlantısı koparılır (personel_no ve pozisyon bu tabloda yoktur)
    UPDATE public.staff_attendance_logs
    SET employee_id = NULL
    WHERE employee_id = p_employee_id;
  END IF;

  -- Kişisel veriler, oturumlar, OTP'ler ve onay logları (IP/UA dahil) kalıcı silinir
  DELETE FROM public.staff_sessions WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_password_resets WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_consents WHERE employee_id = p_employee_id;
  DELETE FROM public.staff_employees WHERE id = p_employee_id;

  RETURN true;
END;
$$;

-- 16d) Atomik Rate Limit Kontrolü
CREATE OR REPLACE FUNCTION public.staff_check_rate_limit(
  p_key TEXT,
  p_limit INTEGER,
  p_window_seconds INTEGER
)
RETURNS TABLE (
  allowed BOOLEAN,
  remaining INTEGER,
  retry_after_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_row public.staff_rate_limits%ROWTYPE;
BEGIN
  SELECT * INTO v_row
  FROM public.staff_rate_limits
  WHERE key = p_key
  FOR UPDATE;

  IF NOT FOUND OR v_row.reset_at <= v_now THEN
    INSERT INTO public.staff_rate_limits (key, count, reset_at)
    VALUES (p_key, 1, v_now + make_interval(secs => p_window_seconds))
    ON CONFLICT (key) DO UPDATE
      SET count = 1, reset_at = v_now + make_interval(secs => p_window_seconds);

    RETURN QUERY SELECT true, GREATEST(0, p_limit - 1), 0;
    RETURN;
  END IF;

  IF v_row.count >= p_limit THEN
    RETURN QUERY SELECT false, 0, GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_row.reset_at - v_now)))::INTEGER);
    RETURN;
  END IF;

  UPDATE public.staff_rate_limits
  SET count = count + 1
  WHERE key = p_key;

  RETURN QUERY SELECT true, GREATEST(0, p_limit - (v_row.count + 1)), 0;
END;
$$;

-- 16e) Süresi Geçmiş OTP, QR Token, Oturum ve Rate-Limit Temizliği
CREATE OR REPLACE FUNCTION public.staff_cleanup_expired()
RETURNS TABLE (
  deleted_otps INTEGER,
  deleted_qr_tokens INTEGER,
  deleted_sessions INTEGER,
  deleted_rate_limits INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_otps INTEGER;
  v_qr INTEGER;
  v_sess INTEGER;
  v_rl INTEGER;
BEGIN
  DELETE FROM public.staff_password_resets
  WHERE expires_at < now() - INTERVAL '1 day' OR used_at IS NOT NULL AND used_at < now() - INTERVAL '1 day';
  GET DIAGNOSTICS v_otps = ROW_COUNT;

  DELETE FROM public.staff_qr_tokens
  WHERE expires_at < now() - INTERVAL '1 day' AND used_at IS NULL;
  GET DIAGNOSTICS v_qr = ROW_COUNT;

  DELETE FROM public.staff_sessions
  WHERE expires_at < now() - INTERVAL '7 days' OR (revoked_at IS NOT NULL AND revoked_at < now() - INTERVAL '7 days');
  GET DIAGNOSTICS v_sess = ROW_COUNT;

  DELETE FROM public.staff_rate_limits
  WHERE reset_at < now();
  GET DIAGNOSTICS v_rl = ROW_COUNT;

  RETURN QUERY SELECT v_otps, v_qr, v_sess, v_rl;
END;
$$;

-- ─── 17. BAŞLANGIÇ VARSAYILAN VERİLERİ (İdempotent) ──────────────────────────
INSERT INTO public.staff_shifts (name, start_time, end_time, late_tolerance_min, weekly_target_hours, weekly_off_day, is_default)
VALUES
  ('Sabah Vardiyası (10:00-18:00)', '10:00', '18:00', 10, 48.00, 0, true),
  ('Akşam Vardiyası (14:00-22:00)', '14:00', '22:00', 10, 48.00, 0, false),
  ('Esnek Vardiya (Saatsiz)', NULL, NULL, 10, 48.00, 0, false)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.staff_positions (name, is_active)
VALUES
  ('Mutfak', true),
  ('Servis', true),
  ('Kasa', true),
  ('Barista', true),
  ('Vardiya Sorumlusu', true)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.staff_settings (key, value)
VALUES
  ('weekly_target_hours', '48'),
  ('kiosk_mask_surname', 'false'),
  ('geofence_enabled', 'false'),
  ('geofence_lat', '41.0663'),
  ('geofence_lng', '28.9126'),
  ('geofence_radius_m', '150'),
  ('qr_ttl_seconds', '30')
ON CONFLICT (key) DO NOTHING;

-- YER TUTUCU TASLAK KVKK & SÖZLEŞME METİNLERİ (v1)
-- UYARI: Bu taslak metinler canlıya geçmeden önce hukuki danışman tarafından gözden geçirilmelidir.
INSERT INTO public.staff_consent_documents (document_type, version, title, content)
VALUES
  (
    'kvkk_aydinlatma',
    '1.0',
    'Personel Mesai Takip Sistemi KVKK Aydınlatma Metni (Taslak v1.0)',
    E'[TASLAK METİN — HUKUKİ DANIŞMAN ONAYI GEREKLİDİR]\n\n6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) uyarınca, TAAM Club (Veri Sorumlusu) tarafından Personel QR Giriş-Çıkış (Mesai Takip) Sistemi kapsamında aşağıdaki kişisel verileriniz işlenmektedir:\n\n1. İşlenen Kişisel Veriler: Ad-soyad, telefon numarası, e-posta adresi (şifre sıfırlama ve hesap güvenliği doğrulaması amacıyla), sistemce atanan personel sicil numarası, pozisyon bilgisi, vardiya ve giriş-çıkış zaman damgaları ile güvenlik amaçlı oturum/IP/cihaz kayıtları. Sistemde hiçbir biyometrik veri (parmak izi, yüz tanıma vb.) toplanmaz.\n\n2. İşleme Amaçları: İş sözleşmesinin ifası, çalışma ve mesai saatlerinin takibi, vardiya planlaması, hesap güvenliği (şifre sıfırlama OTP gönderimi) ve yasal yükümlülüklerin yerine getirilmesi.\n\n3. Saklama ve Silme: Hesabınızı dilediğiniz zaman sistem üzerinden silebilirsiniz. Silme işleminde ad-soyad, telefon, e-posta, şifre ve cihaz/IP kayıtları kalıcı olarak silinir; mesai kayıtları yasal saklama politikasına göre anonimleştirilir veya silinir.\n\n4. KVKK Madde 11 Hakları: Veri sorumlusuna başvurarak verileriniz hakkında bilgi talep etme, düzeltme ve silme haklarınızı kullanabilirsiniz.'
  ),
  (
    'personel_sozlesme',
    '1.0',
    'Personel Takip Sistemi Kullanım Sözleşmesi ve Açık Rıza Beyanı (Taslak v1.0)',
    E'[TASLAK METİN — HUKUKİ DANIŞMAN ONAYI GEREKLİDİR]\n\n1. TAAM Club Personel QR Giriş-Çıkış sistemini yalnızca kendi şahsi hesabım üzerinden ve fiilen işyerinde bulunduğum sırada kullanacağımı kabul ederim.\n2. Hesap bilgilerimi (telefon/şifre) üçüncü kişilerle paylaşmayacağımı, başka bir personel adına giriş-çıkış işlemi yapmayacağımı taahhüt ederim.\n3. Sistemde hesaplanan haftalık çalışma ve fazla mesai sürelerinin bilgilendirme ve takip amaçlı olduğunu, resmi bordro belgesi yerine geçmediğini anladım.\n4. Aydınlatma Metnini okuduğumu ve kişisel verilerimin belirtilen amaçlarla işlenmesine özgür irademle onay verdiğimi beyan ederim.'
  )
ON CONFLICT (document_type, version) DO NOTHING;

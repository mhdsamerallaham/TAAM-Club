-- ============================================================================
-- TAAM Club — Güvenlik Sertleştirme Migration (004)
-- Kapatılan Bulgular: C-02, C-03, H-01, H-03, M-02, M-03, L-03
-- Supabase Dashboard -> SQL Editor üzerinden çalıştırın.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── 1. YETKİLİ ADMİN KONTROL FONKSİYONU (C-02, C-03) ───────────────────────
CREATE OR REPLACE FUNCTION is_taam_admin()
RETURNS BOOLEAN
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN (
    auth.role() = 'authenticated'
    AND (
      COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
      OR lower(COALESCE(auth.jwt() ->> 'email', '')) = 'info@taamclub.com'
    )
  );
END;
$$ LANGUAGE plpgsql;

-- ─── 2. MENÜ & SİTE TABLOLARI RLS SERTLEŞTİRME (C-02) ───────────────────────
-- Categories
DROP POLICY IF EXISTS "Admin full access to categories" ON categories;
DROP POLICY IF EXISTS "Public can read active categories" ON categories;
DROP POLICY IF EXISTS "Authenticated users have full access to categories" ON categories;

CREATE POLICY "Public can read active categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR is_taam_admin());

CREATE POLICY "Only TAAM admin can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (is_taam_admin());

CREATE POLICY "Only TAAM admin can update categories"
  ON categories FOR UPDATE
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

CREATE POLICY "Only TAAM admin can delete categories"
  ON categories FOR DELETE
  TO authenticated
  USING (is_taam_admin());

-- Products
DROP POLICY IF EXISTS "Admin full access to products" ON products;
DROP POLICY IF EXISTS "Public can read active products" ON products;
DROP POLICY IF EXISTS "Authenticated users have full access to products" ON products;

CREATE POLICY "Public can read active products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR is_taam_admin());

CREATE POLICY "Only TAAM admin can insert products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (is_taam_admin());

CREATE POLICY "Only TAAM admin can update products"
  ON products FOR UPDATE
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

CREATE POLICY "Only TAAM admin can delete products"
  ON products FOR DELETE
  TO authenticated
  USING (is_taam_admin());

-- Instagram Posts
DROP POLICY IF EXISTS "Admin full access to instagram posts" ON instagram_posts;
DROP POLICY IF EXISTS "Public can read active instagram posts" ON instagram_posts;
DROP POLICY IF EXISTS "Authenticated users have full access to instagram posts" ON instagram_posts;

CREATE POLICY "Public can read active instagram posts"
  ON instagram_posts FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR is_taam_admin());

CREATE POLICY "Only TAAM admin can insert instagram posts"
  ON instagram_posts FOR INSERT
  TO authenticated
  WITH CHECK (is_taam_admin());

CREATE POLICY "Only TAAM admin can update instagram posts"
  ON instagram_posts FOR UPDATE
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

CREATE POLICY "Only TAAM admin can delete instagram posts"
  ON instagram_posts FOR DELETE
  TO authenticated
  USING (is_taam_admin());

-- Site Settings
DROP POLICY IF EXISTS "Admin full access to site settings" ON site_settings;
DROP POLICY IF EXISTS "Public can read site settings" ON site_settings;
DROP POLICY IF EXISTS "Authenticated users can update site settings" ON site_settings;

CREATE POLICY "Public can read site settings"
  ON site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Only TAAM admin can modify site settings"
  ON site_settings FOR ALL
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

-- ─── 3. REZERVASYON TABLOLARI RLS SERTLEŞTİRME (C-03) ───────────────────────
DROP POLICY IF EXISTS "Admin can manage reservation_settings" ON reservation_settings;
CREATE POLICY "Only TAAM admin can manage reservation_settings"
  ON reservation_settings FOR ALL
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

DROP POLICY IF EXISTS "Admin can select reservations" ON reservations;
CREATE POLICY "Only TAAM admin can select reservations"
  ON reservations FOR SELECT
  TO authenticated
  USING (is_taam_admin());

DROP POLICY IF EXISTS "Admin can update reservations" ON reservations;
CREATE POLICY "Only TAAM admin can update reservations"
  ON reservations FOR UPDATE
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

DROP POLICY IF EXISTS "Admin can manage waitlist" ON reservation_waitlist;
CREATE POLICY "Only TAAM admin can manage waitlist"
  ON reservation_waitlist FOR ALL
  TO authenticated
  USING (is_taam_admin()) WITH CHECK (is_taam_admin());

-- ─── 4. KVKK ONAY ALANI & ÜST UZUNLUK KISITLARI (H-03, M-03) ────────────────
ALTER TABLE reservations
  ADD COLUMN IF NOT EXISTS kvkk_consent_at TIMESTAMPTZ;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_rz_fullname_len') THEN
    ALTER TABLE reservations ADD CONSTRAINT chk_rz_fullname_len CHECK (char_length(full_name) <= 100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_rz_note_len') THEN
    ALTER TABLE reservations ADD CONSTRAINT chk_rz_note_len CHECK (char_length(COALESCE(note, '')) <= 500);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_rz_email_len') THEN
    ALTER TABLE reservations ADD CONSTRAINT chk_rz_email_len CHECK (char_length(COALESCE(email, '')) <= 160);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_rz_tags_len') THEN
    ALTER TABLE reservations ADD CONSTRAINT chk_rz_tags_len CHECK (COALESCE(array_length(tags, 1), 0) <= 10);
  END IF;
END $$;

-- ─── 5. MERKEZİ DENETİM KAYDI (AUDIT LOG — PII İÇERMEZ) (M-02) ─────────────
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_email TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON admin_audit_logs(created_at DESC);
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Only TAAM admin can read audit logs" ON admin_audit_logs;
CREATE POLICY "Only TAAM admin can read audit logs"
  ON admin_audit_logs FOR SELECT
  TO authenticated
  USING (is_taam_admin());

-- ─── 6. KRİPTOGRAFİK RASTGELE REZERVASYON KODU ÜRETİCİ (H-01) ───────────────
CREATE OR REPLACE FUNCTION generate_random_reservation_code(p_year TEXT)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes BYTEA := gen_random_bytes(6);
  v_token TEXT := '';
  v_i INT;
BEGIN
  FOR v_i IN 0..5 LOOP
    v_token := v_token || substr(v_alphabet, (get_byte(v_bytes, v_i) % length(v_alphabet)) + 1, 1);
  END LOOP;
  RETURN 'TAAM-' || p_year || '-' || v_token;
END;
$$;

-- ─── 7. SORGULAMA RATE LIMIT TABLOSU & GÜVENLİ LOOKUP RPC (H-01) ────────────
CREATE TABLE IF NOT EXISTS reservation_lookup_attempts (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code_key TEXT NOT NULL,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lookup_attempts_key_time
  ON reservation_lookup_attempts(code_key, attempted_at DESC);

ALTER TABLE reservation_lookup_attempts ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION lookup_reservation_by_code(
  p_code TEXT,
  p_phone_last4 TEXT
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_code TEXT := upper(trim(COALESCE(p_code, '')));
  v_clean_last4 TEXT := regexp_replace(COALESCE(p_phone_last4, ''), '\D', '', 'g');
  v_attempts INT;
  v_row reservations%ROWTYPE;
BEGIN
  IF char_length(v_clean_code) < 6 OR char_length(v_clean_last4) <> 4 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Geçerli bir rezervasyon kodu ve telefonun son 4 hanesini girin.');
  END IF;

  -- Son 15 dakikada aynı kod için 8+ başarısız deneme engeli
  SELECT COUNT(*) INTO v_attempts
  FROM reservation_lookup_attempts
  WHERE code_key = v_clean_code
    AND attempted_at > now() - INTERVAL '15 minutes';

  IF v_attempts >= 8 THEN
    RETURN jsonb_build_object('ok', false, 'message', 'Çok fazla hatalı deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyin.');
  END IF;

  SELECT * INTO v_row
  FROM reservations
  WHERE upper(trim(reservation_code)) = v_clean_code
    AND right(regexp_replace(phone, '\D', '', 'g'), 4) = v_clean_last4
  LIMIT 1;

  IF NOT FOUND THEN
    INSERT INTO reservation_lookup_attempts (code_key) VALUES (v_clean_code);
    RETURN jsonb_build_object('ok', false, 'message', 'Rezervasyon bulunamadı. Lütfen kodu ve telefonun son 4 hanesini kontrol edin.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'reservation', jsonb_build_object(
      'reservation_code', v_row.reservation_code,
      'full_name', v_row.full_name,
      'guest_count', v_row.guest_count,
      'reservation_date', v_row.reservation_date,
      'reservation_time', v_row.reservation_time,
      'status', v_row.status,
      'tags', v_row.tags,
      'created_at', v_row.created_at
    )
  );
END;
$$ LANGUAGE plpgsql;

-- ─── 8. GÜVENLİ REZERVASYON OLUŞTURMA RPC GÜNCELLEMESİ (H-01, H-03, M-03) ──
CREATE OR REPLACE FUNCTION create_reservation_safe(
  p_full_name TEXT,
  p_phone TEXT,
  p_email TEXT,
  p_guest_count INT,
  p_reservation_date DATE,
  p_reservation_time TEXT,
  p_note TEXT DEFAULT '',
  p_tags TEXT[] DEFAULT '{}',
  p_source TEXT DEFAULT 'web',
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings reservation_settings%ROWTYPE;
  v_now_ist TIMESTAMP;
  v_req_ts TIMESTAMP;
  v_slot_min INT;
  v_open_min INT;
  v_close_min INT;
  v_norm_phone TEXT;
  v_occupied INT;
  v_existing_row reservations%ROWTYPE;
  v_recent_count INT;
  v_same_slot_dup INT;
  v_same_day_other INT;
  v_code TEXT;
  v_inserted reservations%ROWTYPE;
  v_blocked BOOLEAN;
BEGIN
  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    SELECT * INTO v_existing_row FROM reservations WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object('ok', true, 'reservation', to_jsonb(v_existing_row), 'same_day_warning', false, 'idempotent', true);
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('taam_rz_' || p_reservation_date::TEXT));
  SELECT * INTO v_settings FROM reservation_settings WHERE id = 1;

  -- Girdi uzunluk ve format doğrulamaları (M-03)
  IF p_full_name IS NULL OR char_length(trim(p_full_name)) < 2 OR char_length(trim(p_full_name)) > 100 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_NAME', 'message', 'Ad soyad 2 ile 100 karakter arasında olmalıdır.');
  END IF;

  IF char_length(COALESCE(p_note, '')) > 500 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_NOTE', 'message', 'Özel not en fazla 500 karakter olabilir.');
  END IF;

  IF NULLIF(trim(COALESCE(p_email, '')), '') IS NOT NULL
     AND (char_length(trim(p_email)) > 160 OR trim(p_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_EMAIL', 'message', 'Geçerli bir e-posta adresi girin.');
  END IF;

  IF COALESCE(array_length(p_tags, 1), 0) > 10 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_TAGS', 'message', 'En fazla 10 etiket seçilebilir.');
  END IF;

  v_norm_phone := regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g');
  IF char_length(v_norm_phone) < 10 OR char_length(v_norm_phone) > 15 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_PHONE', 'message', 'Lütfen geçerli bir telefon numarası girin.');
  END IF;

  IF p_guest_count < 1 OR p_guest_count > v_settings.max_guests_per_reservation THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_GUESTS', 'message', format('Tek rezervasyonda en fazla %s kişi seçebilirsiniz.', v_settings.max_guests_per_reservation));
  END IF;

  v_now_ist := now() AT TIME ZONE 'Europe/Istanbul';
  v_req_ts := (p_reservation_date::TEXT || ' ' || p_reservation_time)::TIMESTAMP;

  IF v_req_ts < v_now_ist + (v_settings.min_lead_minutes || ' minutes')::INTERVAL THEN
    RETURN jsonb_build_object('ok', false, 'code', 'PAST_OR_TOO_SOON', 'message', format('Rezervasyon en az %s dakika öncesinden yapılabilir.', v_settings.min_lead_minutes));
  END IF;

  IF p_reservation_date > (v_now_ist::DATE + v_settings.max_advance_days) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'TOO_FAR', 'message', format('En fazla %s gün sonrası için rezervasyon yapılabilir.', v_settings.max_advance_days));
  END IF;

  IF EXTRACT(DOW FROM p_reservation_date)::INT = ANY(v_settings.closed_weekdays)
     OR (p_reservation_date::TEXT = ANY(v_settings.closed_dates)) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'CLOSED_DAY', 'message', 'Seçtiğiniz tarih rezervasyona kapalıdır.');
  END IF;

  v_slot_min := rz_time_to_minutes(p_reservation_time);
  v_open_min := rz_time_to_minutes(v_settings.open_time);
  v_close_min := rz_time_to_minutes(v_settings.close_time);
  IF v_slot_min < v_open_min OR v_slot_min >= v_close_min THEN
    RETURN jsonb_build_object('ok', false, 'code', 'OUTSIDE_HOURS', 'message', 'Seçtiğiniz saat çalışma saatlerimiz dışındadır.');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(v_settings.blocked_slots) elem
    WHERE elem->>'date' = p_reservation_date::TEXT
      AND (elem->>'time' = p_reservation_time OR COALESCE(elem->>'time', '') = '')
  ) INTO v_blocked;

  IF v_blocked THEN
    RETURN jsonb_build_object('ok', false, 'code', 'SLOT_BLOCKED', 'message', 'Bu tarih veya saat özel etkinlik nedeniyle kapatılmıştır.');
  END IF;

  SELECT COUNT(*) INTO v_recent_count
  FROM reservations
  WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
    AND created_at > now() - INTERVAL '2 minutes';

  IF v_recent_count >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'RATE_LIMITED', 'message', 'Çok fazla deneme yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.');
  END IF;

  SELECT COUNT(*) INTO v_same_slot_dup
  FROM reservations
  WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
    AND reservation_date = p_reservation_date
    AND reservation_time = p_reservation_time
    AND status IN ('pending', 'confirmed');

  IF v_same_slot_dup > 0 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'DUPLICATE_SLOT', 'message', 'Bu telefon numarası ile seçtiğiniz tarih ve saatte zaten aktif bir rezervasyonunuz bulunuyor.');
  END IF;

  SELECT COUNT(*) INTO v_same_day_other
  FROM reservations
  WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
    AND reservation_date = p_reservation_date
    AND reservation_time <> p_reservation_time
    AND status IN ('pending', 'confirmed');

  SELECT COALESCE(SUM(guest_count), 0) INTO v_occupied
  FROM reservations
  WHERE reservation_date = p_reservation_date
    AND status IN ('pending', 'confirmed', 'completed')
    AND abs(rz_time_to_minutes(reservation_time) - v_slot_min) < v_settings.dining_duration_minutes;

  IF (v_occupied + p_guest_count) > v_settings.hourly_capacity THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'CAPACITY_FULL',
      'remaining', GREATEST(0, v_settings.hourly_capacity - v_occupied),
      'message', 'Bu saat az önce doldu, lütfen başka bir saat seçin.'
    );
  END IF;

  -- Kriptografik tahmin edilemez kod (H-01)
  v_code := generate_random_reservation_code(to_char(v_now_ist, 'YYYY'));

  INSERT INTO reservations (
    reservation_code, full_name, phone, email, guest_count,
    reservation_date, reservation_time, note, tags, status,
    is_seen, source, idempotency_key, kvkk_consent_at, status_history
  ) VALUES (
    v_code, trim(p_full_name), trim(p_phone), NULLIF(trim(COALESCE(p_email, '')), ''), p_guest_count,
    p_reservation_date, p_reservation_time, COALESCE(trim(p_note), ''), COALESCE(p_tags, '{}'), 'pending',
    false, COALESCE(p_source, 'web'), NULLIF(trim(COALESCE(p_idempotency_key, '')), ''), now(),
    jsonb_build_array(jsonb_build_object('status', 'pending', 'at', now(), 'note', 'Müşteri tarafından oluşturuldu'))
  )
  RETURNING * INTO v_inserted;

  RETURN jsonb_build_object('ok', true, 'reservation', to_jsonb(v_inserted), 'same_day_warning', (v_same_day_other > 0));
END;
$$ LANGUAGE plpgsql;

-- ─── 9. ADMİN DURUM GÜNCELLEME RPC'SİNE YETKİ + AUDIT LOG EKLEME (C-03, M-02)
CREATE OR REPLACE FUNCTION update_reservation_status_safe(
  p_id UUID,
  p_new_status TEXT,
  p_admin_note TEXT DEFAULT '',
  p_force_override BOOLEAN DEFAULT false
)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row reservations%ROWTYPE;
  v_settings reservation_settings%ROWTYPE;
  v_occupied INT;
  v_slot_min INT;
  v_updated reservations%ROWTYPE;
BEGIN
  -- Sunucu tarafı admin yetki doğrulaması (C-03)
  IF NOT is_taam_admin() THEN
    RETURN jsonb_build_object('ok', false, 'code', 'UNAUTHORIZED', 'message', 'Bu işlem için yönetici yetkisi gereklidir.');
  END IF;

  IF p_new_status NOT IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show') THEN
    RETURN jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Geçersiz durum değeri.');
  END IF;

  SELECT * INTO v_row FROM reservations WHERE id = p_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Rezervasyon bulunamadı.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('taam_rz_' || v_row.reservation_date::TEXT));
  SELECT * INTO v_settings FROM reservation_settings WHERE id = 1;

  IF v_row.status IN ('cancelled', 'no_show') AND p_new_status IN ('confirmed', 'pending') AND NOT p_force_override THEN
    v_slot_min := rz_time_to_minutes(v_row.reservation_time);
    SELECT COALESCE(SUM(guest_count), 0) INTO v_occupied
    FROM reservations
    WHERE reservation_date = v_row.reservation_date
      AND id <> v_row.id
      AND status IN ('pending', 'confirmed', 'completed')
      AND abs(rz_time_to_minutes(reservation_time) - v_slot_min) < v_settings.dining_duration_minutes;

    IF (v_occupied + v_row.guest_count) > v_settings.hourly_capacity THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'OVERRIDE_REQUIRED',
        'remaining', GREATEST(0, v_settings.hourly_capacity - v_occupied),
        'message', 'Bu saat şu an dolu. Kapasiteyi aşarak yine de onaylamak istiyor musunuz?'
      );
    END IF;
  END IF;

  UPDATE reservations
  SET
    status = p_new_status,
    is_seen = true,
    admin_note = CASE WHEN length(trim(COALESCE(p_admin_note, ''))) > 0 THEN left(trim(p_admin_note), 300) ELSE admin_note END,
    status_changed_at = now(),
    status_history = status_history || jsonb_build_array(jsonb_build_object(
      'from', v_row.status,
      'status', p_new_status,
      'at', now(),
      'note', left(COALESCE(trim(p_admin_note), ''), 300),
      'override', p_force_override
    ))
  WHERE id = p_id
  RETURNING * INTO v_updated;

  -- PII içermeyen denetim kaydı (M-02)
  INSERT INTO admin_audit_logs (actor_email, action, entity_type, entity_id, metadata)
  VALUES (
    COALESCE(auth.jwt() ->> 'email', 'admin'),
    'reservation.status_change',
    'reservation',
    v_row.reservation_code,
    jsonb_build_object('from', v_row.status, 'to', p_new_status, 'override', p_force_override)
  );

  RETURN jsonb_build_object('ok', true, 'reservation', to_jsonb(v_updated));
END;
$$ LANGUAGE plpgsql;

-- ─── 10. KVKK VERİ SAKLAMA / ANONİMLEŞTİRME FONKSİYONU (L-03) ───────────────
CREATE OR REPLACE FUNCTION anonymize_old_reservations(p_days INT DEFAULT 365)
RETURNS INT
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INT;
BEGIN
  IF NOT is_taam_admin() THEN
    RAISE EXCEPTION 'Bu işlem için yönetici yetkisi gereklidir.';
  END IF;

  UPDATE reservations
  SET
    full_name = 'Anonim Misafir',
    phone = '0000000000',
    email = NULL,
    note = '',
    admin_note = ''
  WHERE reservation_date < (CURRENT_DATE - p_days)
    AND status IN ('completed', 'cancelled', 'no_show')
    AND full_name <> 'Anonim Misafir';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$ LANGUAGE plpgsql;

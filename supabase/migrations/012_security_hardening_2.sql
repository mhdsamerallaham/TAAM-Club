-- ============================================================================
-- TAAM CLUB — GÜVENLİK SERTLEŞTİRMESİ #2 (EKLEMELİ MİGRATION)
-- ============================================================================
-- ÖNEMLİ ÖN KOŞUL:
-- Bu migration'ı çalıştırmadan ÖNCE mevcut admin kullanıcısına app_metadata.role = 'admin'
-- atanmış olmalıdır! Aksi halde admin paneli erişimi kilitlenir.
--
--   UPDATE auth.users
--   SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
--   WHERE lower(email) = 'info@taamclub.com';
--
-- Not: DROP / TRUNCATE / mevcut veriyi bozan komut YOKTUR.
-- ============================================================================

-- ─── 1. ADMİN YETKİSİ: E-POSTA FALLBACK KALDIRILDI (SADECE app_metadata.role) ─
CREATE OR REPLACE FUNCTION public.is_taam_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

REVOKE ALL ON FUNCTION public.is_taam_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_taam_admin() TO authenticated, service_role;

-- ─── 2. ATOMİK OTP DENEME SAYACI + KİLİT KONTROLÜ (YARIŞ KOŞULU DÜZELTMESİ) ───
CREATE OR REPLACE FUNCTION public.staff_record_otp_failure(
  p_reset_id UUID,
  p_max_attempts INT DEFAULT 5,
  p_lock_minutes INT DEFAULT 15
)
RETURNS TABLE (
  attempts INT,
  locked_until TIMESTAMPTZ,
  is_locked BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempts INT;
  v_locked_until TIMESTAMPTZ;
  v_now TIMESTAMPTZ := now();
BEGIN
  UPDATE public.staff_password_resets
  SET
    attempts = staff_password_resets.attempts + 1,
    locked_until = CASE
      WHEN staff_password_resets.attempts + 1 >= GREATEST(1, p_max_attempts)
        THEN v_now + make_interval(mins => GREATEST(1, p_lock_minutes))
      ELSE staff_password_resets.locked_until
    END
  WHERE id = p_reset_id
    AND used_at IS NULL
  RETURNING staff_password_resets.attempts, staff_password_resets.locked_until
  INTO v_attempts, v_locked_until;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 0, NULL::TIMESTAMPTZ, false;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    v_attempts,
    v_locked_until,
    (v_locked_until IS NOT NULL AND v_locked_until > v_now);
END;
$$;

-- ─── 3. REZERVASYON OLUŞTURMA: GLOBAL LİMİT + MÜŞTERİYE GÜVENLİ ALAN DÖNÜŞÜ ───
CREATE OR REPLACE FUNCTION public.create_reservation_safe(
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
  v_global_recent_count INT;
  v_global_pending_count INT;
  v_phone_pending_count INT;
  v_same_slot_dup INT;
  v_same_day_other INT;
  v_code TEXT;
  v_inserted reservations%ROWTYPE;
  v_blocked BOOLEAN;
BEGIN
  -- İdempotent dönüş: yalnızca müşterinin görmesi gereken güvenli alanlar (admin_note, status_history, email yok)
  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    SELECT * INTO v_existing_row FROM reservations WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'ok', true,
        'reservation', jsonb_build_object(
          'id', v_existing_row.id,
          'reservation_code', v_existing_row.reservation_code,
          'full_name', v_existing_row.full_name,
          'phone', v_existing_row.phone,
          'guest_count', v_existing_row.guest_count,
          'reservation_date', v_existing_row.reservation_date,
          'reservation_time', v_existing_row.reservation_time,
          'note', v_existing_row.note,
          'tags', v_existing_row.tags,
          'status', v_existing_row.status,
          'created_at', v_existing_row.created_at
        ),
        'same_day_warning', false,
        'idempotent', true
      );
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('taam_rz_' || p_reservation_date::TEXT));
  SELECT * INTO v_settings FROM reservation_settings WHERE id = 1;

  -- Global dakika başı oluşturma limiti (bot/flood koruması)
  SELECT COUNT(*) INTO v_global_recent_count
  FROM reservations
  WHERE created_at > now() - INTERVAL '1 minute';

  IF v_global_recent_count >= 15 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'GLOBAL_RATE_LIMITED',
      'message', 'Şu an çok yoğun rezervasyon talebi alıyoruz. Lütfen 1 dakika sonra tekrar deneyin.'
    );
  END IF;

  -- Global aktif bekleyen (pending) rezervasyon üst sınırı
  SELECT COUNT(*) INTO v_global_pending_count
  FROM reservations
  WHERE status = 'pending';

  IF v_global_pending_count >= 150 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'PENDING_LIMIT_REACHED',
      'message', 'Rezervasyon kuyruğu şu an dolu. Lütfen restoranımızla doğrudan iletişime geçin.'
    );
  END IF;

  -- Girdi uzunluk ve format doğrulamaları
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

  -- Aynı telefon için kısa süreli limit
  SELECT COUNT(*) INTO v_recent_count
  FROM reservations
  WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
    AND created_at > now() - INTERVAL '2 minutes';

  IF v_recent_count >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'RATE_LIMITED', 'message', 'Çok fazla deneme yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.');
  END IF;

  -- Aynı telefon için maksimum bekleyen (pending) rezervasyon sınırı
  SELECT COUNT(*) INTO v_phone_pending_count
  FROM reservations
  WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
    AND status = 'pending';

  IF v_phone_pending_count >= 3 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'TOO_MANY_PENDING', 'message', 'Bu telefon numarası ile onay bekleyen en fazla 3 aktif rezervasyonunuz olabilir.');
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

  -- Yalnızca müşteriye güvenli alanlar döndürülür
  RETURN jsonb_build_object(
    'ok', true,
    'reservation', jsonb_build_object(
      'id', v_inserted.id,
      'reservation_code', v_inserted.reservation_code,
      'full_name', v_inserted.full_name,
      'phone', v_inserted.phone,
      'guest_count', v_inserted.guest_count,
      'reservation_date', v_inserted.reservation_date,
      'reservation_time', v_inserted.reservation_time,
      'note', v_inserted.note,
      'tags', v_inserted.tags,
      'status', v_inserted.status,
      'created_at', v_inserted.created_at
    ),
    'same_day_warning', (v_same_day_other > 0)
  );
END;
$$ LANGUAGE plpgsql;

-- ─── 4. REZERVASYON KODU ÜRETİCİ (extensions.gen_random_bytes) & TEMİZLİK ────
CREATE OR REPLACE FUNCTION public.generate_random_reservation_code(p_year TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
DECLARE
  v_alphabet CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes BYTEA := extensions.gen_random_bytes(6);
  v_token TEXT := '';
  v_i INT;
BEGIN
  FOR v_i IN 0..5 LOOP
    v_token := v_token || substr(v_alphabet, (get_byte(v_bytes, v_i) % length(v_alphabet)) + 1, 1);
  END LOOP;
  RETURN 'TAAM-' || p_year || '-' || v_token;
END;
$$;

CREATE OR REPLACE FUNCTION public.reservation_cleanup_lookup_attempts(p_hours INT DEFAULT 24)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_deleted INTEGER := 0;
BEGIN
  DELETE FROM public.reservation_lookup_attempts
  WHERE attempted_at < now() - make_interval(hours => GREATEST(1, p_hours));
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- ─── 5. SECURITY DEFINER FONKSİYON YETKİ KISITLAMALARI (EN ÖNCELİKLİ) ────────
-- 5a) staff_* fonksiyonları: SADECE service_role çalıştırabilir
REVOKE ALL ON FUNCTION public.staff_approve_employee(UUID, UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_approve_employee(UUID, UUID, UUID) TO service_role;

REVOKE ALL ON FUNCTION public.staff_consume_qr_and_record(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_consume_qr_and_record(TEXT, UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.staff_delete_employee_account(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_delete_employee_account(UUID, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.staff_check_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_check_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.staff_cleanup_expired() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_cleanup_expired() TO service_role;

REVOKE ALL ON FUNCTION public.staff_record_otp_failure(UUID, INT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.staff_record_otp_failure(UUID, INT, INT) TO service_role;

-- 5b) gbp_* fonksiyonları: SADECE service_role çalıştırabilir (+ search_path sertleştirmesi)
ALTER FUNCTION public.gbp_claim_daily_slot(DATE, INTEGER) SET search_path = public;
REVOKE ALL ON FUNCTION public.gbp_claim_daily_slot(DATE, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gbp_claim_daily_slot(DATE, INTEGER) TO service_role;

ALTER FUNCTION public.gbp_release_daily_slot(DATE) SET search_path = public;
REVOKE ALL ON FUNCTION public.gbp_release_daily_slot(DATE) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gbp_release_daily_slot(DATE) TO service_role;

ALTER FUNCTION public.gbp_cleanup_expired(INTEGER) SET search_path = public;
REVOKE ALL ON FUNCTION public.gbp_cleanup_expired(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.gbp_cleanup_expired(INTEGER) TO service_role;

-- 5c) Rezervasyon iç / bakım fonksiyonları: SADECE service_role çalıştırabilir
REVOKE ALL ON FUNCTION public.anonymize_old_reservations(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.anonymize_old_reservations(INT) TO service_role;

REVOKE ALL ON FUNCTION public.generate_random_reservation_code(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.generate_random_reservation_code(TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.reservation_cleanup_lookup_attempts(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reservation_cleanup_lookup_attempts(INT) TO service_role;

-- 5d) Admin rezervasyon durum güncelleme: PUBLIC ve anon'a kapalı, authenticated (+ iç is_taam_admin kontrolü) ve service_role'a açık
REVOKE ALL ON FUNCTION public.update_reservation_status_safe(UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_reservation_status_safe(UUID, TEXT, TEXT, BOOLEAN) TO authenticated, service_role;

-- 5e) Bilinçli olarak anon'a açık kalan 4 halka açık rezervasyon fonksiyonu:
--   - public.create_reservation_safe(...)
--   - public.lookup_reservation_by_code(TEXT, TEXT)
--   - public.join_reservation_waitlist(...)
--   - public.get_public_reservation_availability(DATE, DATE)
-- Bu 4 fonksiyon dışındaki TÜM public.SECURITY DEFINER fonksiyonlar anon'a kapatılmıştır.

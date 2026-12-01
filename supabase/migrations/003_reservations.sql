  -- ============================================================================
  -- TAAM Club — Rezervasyon Sistemi Veritabanı Şeması, RLS, Realtime & RPC
  -- ============================================================================
  -- Bu dosyayı Supabase Dashboard -> SQL Editor üzerinden çalıştırın.
  -- Özellikler:
  --   1. reservations, reservation_waitlist ve reservation_settings tabloları
  --   2. Fiziksel silmeyi engelleyen trigger (rezervasyonlar ASLA silinmez)
  --   3. Race-condition korumalı (pg_advisory_xact_lock) sunucu taraflı kayıt RPC
  --   4. PII sızdırmayan anonim müsaitlik RPC'si
  --   5. Row Level Security (RLS) ve Supabase Realtime yayını
  -- ============================================================================

  CREATE EXTENSION IF NOT EXISTS "pgcrypto";

  -- ─── 1. REZERVASYON AYARLARI TABLOSU (Singleton) ────────────────────────────
  CREATE TABLE IF NOT EXISTS reservation_settings (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    hourly_capacity INT NOT NULL DEFAULT 40 CHECK (hourly_capacity BETWEEN 1 AND 500),
    max_guests_per_reservation INT NOT NULL DEFAULT 10 CHECK (max_guests_per_reservation BETWEEN 1 AND 50),
    slot_interval_minutes INT NOT NULL DEFAULT 30 CHECK (slot_interval_minutes IN (15, 30, 60)),
    dining_duration_minutes INT NOT NULL DEFAULT 90 CHECK (dining_duration_minutes BETWEEN 30 AND 300),
    min_lead_minutes INT NOT NULL DEFAULT 120 CHECK (min_lead_minutes BETWEEN 0 AND 1440),
    max_advance_days INT NOT NULL DEFAULT 30 CHECK (max_advance_days BETWEEN 1 AND 180),
    pending_alert_minutes INT NOT NULL DEFAULT 30 CHECK (pending_alert_minutes BETWEEN 5 AND 1440),
    open_time TEXT NOT NULL DEFAULT '10:00',
    close_time TEXT NOT NULL DEFAULT '22:00',
    closed_weekdays INT[] NOT NULL DEFAULT '{}',      -- 0=Pazar, 1=Pazartesi ... 6=Cumartesi
    closed_dates TEXT[] NOT NULL DEFAULT '{}',        -- ['2026-12-31', ...]
    blocked_slots JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{"date":"2026-12-12","time":"20:00","reason":"Özel etkinlik"}]
    whatsapp_number TEXT NOT NULL DEFAULT '90XXXXXXXXXX',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  INSERT INTO reservation_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

  -- ─── 2. REZERVASYONLAR TABLOSU ──────────────────────────────────────────────
  CREATE SEQUENCE IF NOT EXISTS reservation_code_seq START 1;

  CREATE TABLE IF NOT EXISTS reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reservation_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    phone TEXT NOT NULL CHECK (char_length(regexp_replace(phone, '\D', '', 'g')) >= 10),
    email TEXT,
    guest_count INT NOT NULL CHECK (guest_count BETWEEN 1 AND 20),
    reservation_date DATE NOT NULL,
    reservation_time TEXT NOT NULL CHECK (reservation_time ~ '^\d{2}:\d{2}$'),
    note TEXT DEFAULT '',
    tags TEXT[] NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show')),
    is_seen BOOLEAN NOT NULL DEFAULT false,
    source TEXT NOT NULL DEFAULT 'web',
    admin_note TEXT DEFAULT '',
    status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    idempotency_key TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    status_changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  CREATE INDEX IF NOT EXISTS idx_reservations_date_time ON reservations(reservation_date, reservation_time);
  CREATE INDEX IF NOT EXISTS idx_reservations_status ON reservations(status);
  CREATE INDEX IF NOT EXISTS idx_reservations_phone ON reservations(phone);
  CREATE INDEX IF NOT EXISTS idx_reservations_code ON reservations(reservation_code);
  CREATE INDEX IF NOT EXISTS idx_reservations_is_seen ON reservations(is_seen);

  -- Fiziksel silmeyi veritabanı seviyesinde kesin olarak yasakla
  CREATE OR REPLACE FUNCTION prevent_reservation_physical_delete()
  RETURNS TRIGGER AS $$
  BEGIN
    RAISE EXCEPTION 'Rezervasyon kayıtları fiziksel olarak silinemez; yalnızca durumu güncellenebilir.';
  END;
  $$ LANGUAGE plpgsql;

  DROP TRIGGER IF EXISTS trg_prevent_reservation_delete ON reservations;
  CREATE TRIGGER trg_prevent_reservation_delete
    BEFORE DELETE ON reservations
    FOR EACH ROW EXECUTE FUNCTION prevent_reservation_physical_delete();

  -- updated_at otomatik güncelleme
  CREATE OR REPLACE FUNCTION touch_reservation_updated_at()
  RETURNS TRIGGER AS $$
  BEGIN
    NEW.updated_at = now();
    RETURN NEW;
  END;
  $$ LANGUAGE plpgsql;

  DROP TRIGGER IF EXISTS trg_reservations_updated_at ON reservations;
  CREATE TRIGGER trg_reservations_updated_at
    BEFORE UPDATE ON reservations
    FOR EACH ROW EXECUTE FUNCTION touch_reservation_updated_at();

  -- ─── 3. BEKLEME LİSTESİ TABLOSU ─────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS reservation_waitlist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    phone TEXT NOT NULL CHECK (char_length(regexp_replace(phone, '\D', '', 'g')) >= 10),
    email TEXT,
    guest_count INT NOT NULL CHECK (guest_count BETWEEN 1 AND 20),
    preferred_date DATE NOT NULL,
    preferred_time TEXT,
    note TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'notified', 'converted', 'dismissed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  CREATE INDEX IF NOT EXISTS idx_waitlist_date ON reservation_waitlist(preferred_date, status);

  -- ─── 4. ROW LEVEL SECURITY (RLS) ────────────────────────────────────────────
  ALTER TABLE reservation_settings ENABLE ROW LEVEL SECURITY;
  ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;
  ALTER TABLE reservation_waitlist ENABLE ROW LEVEL SECURITY;

  -- Ayarları herkes okuyabilir (müşteri saat/kapasite bilgisi için), sadece admin güncelleyebilir
  DROP POLICY IF EXISTS "Public can read reservation_settings" ON reservation_settings;
  CREATE POLICY "Public can read reservation_settings"
    ON reservation_settings FOR SELECT
    USING (true);

  DROP POLICY IF EXISTS "Admin can manage reservation_settings" ON reservation_settings;
  CREATE POLICY "Admin can manage reservation_settings"
    ON reservation_settings FOR ALL
    TO authenticated
    USING (true) WITH CHECK (true);

  -- Rezervasyonlar: Anonim kullanıcı doğrudan SELECT/UPDATE/DELETE yapamaz!
  -- Kayıt ekleme create_reservation_safe() SECURITY DEFINER RPC üzerinden yapılır.
  DROP POLICY IF EXISTS "Admin can select reservations" ON reservations;
  CREATE POLICY "Admin can select reservations"
    ON reservations FOR SELECT
    TO authenticated
    USING (true);

  DROP POLICY IF EXISTS "Admin can update reservations" ON reservations;
  CREATE POLICY "Admin can update reservations"
    ON reservations FOR UPDATE
    TO authenticated
    USING (true) WITH CHECK (true);

  -- Bekleme listesi: Sadece admin okuyup güncelleyebilir; müşteri RPC ile ekler
  DROP POLICY IF EXISTS "Admin can manage waitlist" ON reservation_waitlist;
  CREATE POLICY "Admin can manage waitlist"
    ON reservation_waitlist FOR ALL
    TO authenticated
    USING (true) WITH CHECK (true);

  -- ─── 5. YARDIMCI FONKSİYON: HH:MM -> DAKİKA ─────────────────────────────────
  CREATE OR REPLACE FUNCTION rz_time_to_minutes(t TEXT)
  RETURNS INT AS $$
  BEGIN
    RETURN split_part(t, ':', 1)::INT * 60 + split_part(t, ':', 2)::INT;
  END;
  $$ LANGUAGE plpgsql IMMUTABLE;

  -- ─── 6. ANONİM MÜSAİTLİK RPC (PII sızdırmaz) ────────────────────────────────
  CREATE OR REPLACE FUNCTION get_public_reservation_availability(
    p_start_date DATE,
    p_end_date DATE
  )
  RETURNS TABLE (
    reservation_date DATE,
    reservation_time TEXT,
    guest_count INT,
    status TEXT
  )
  SECURITY DEFINER
  SET search_path = public
  AS $$
  BEGIN
    RETURN QUERY
    SELECT r.reservation_date, r.reservation_time, r.guest_count, r.status
    FROM reservations r
    WHERE r.reservation_date BETWEEN p_start_date AND p_end_date
      AND r.status IN ('pending', 'confirmed', 'completed');
  END;
  $$ LANGUAGE plpgsql;

  GRANT EXECUTE ON FUNCTION get_public_reservation_availability(DATE, DATE) TO anon, authenticated;

  -- ─── 7. RACE-CONDITION KORUMALI REZERVASYON OLUŞTURMA RPC ───────────────────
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
    v_existing_id UUID;
    v_existing_row reservations%ROWTYPE;
    v_recent_count INT;
    v_same_slot_dup INT;
    v_same_day_other INT;
    v_code TEXT;
    v_inserted reservations%ROWTYPE;
    v_blocked BOOLEAN;
  BEGIN
    -- 1. Idempotency (çift tıklama / ağ tekrarı koruması)
    IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
      SELECT * INTO v_existing_row FROM reservations WHERE idempotency_key = p_idempotency_key;
      IF FOUND THEN
        RETURN jsonb_build_object(
          'ok', true,
          'reservation', to_jsonb(v_existing_row),
          'same_day_warning', false,
          'idempotent', true
        );
      END IF;
    END IF;

    -- 2. Tarih bazlı işlem kilidi (aynı anda son yeri almaya çalışan 2 isteği sıraya sokar)
    PERFORM pg_advisory_xact_lock(hashtext('taam_rz_' || p_reservation_date::TEXT));

    -- 3. Ayarları oku
    SELECT * INTO v_settings FROM reservation_settings WHERE id = 1;

    -- 4. Sunucu tarafı doğrulamalar
    IF p_full_name IS NULL OR char_length(trim(p_full_name)) < 2 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'INVALID_NAME', 'message', 'Lütfen geçerli bir ad soyad girin.');
    END IF;

    v_norm_phone := regexp_replace(COALESCE(p_phone, ''), '\D', '', 'g');
    IF char_length(v_norm_phone) < 10 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'INVALID_PHONE', 'message', 'Lütfen geçerli bir telefon numarası girin.');
    END IF;

    IF p_guest_count < 1 OR p_guest_count > v_settings.max_guests_per_reservation THEN
      RETURN jsonb_build_object('ok', false, 'code', 'INVALID_GUESTS', 'message', format('Tek rezervasyonda en fazla %s kişi seçebilirsiniz.', v_settings.max_guests_per_reservation));
    END IF;

    -- Türkiye saati (Europe/Istanbul) kontrolleri
    v_now_ist := now() AT TIME ZONE 'Europe/Istanbul';
    v_req_ts := (p_reservation_date::TEXT || ' ' || p_reservation_time)::TIMESTAMP;

    IF v_req_ts < v_now_ist + (v_settings.min_lead_minutes || ' minutes')::INTERVAL THEN
      RETURN jsonb_build_object('ok', false, 'code', 'PAST_OR_TOO_SOON', 'message', format('Rezervasyon en az %s dakika öncesinden yapılabilir.', v_settings.min_lead_minutes));
    END IF;

    IF p_reservation_date > (v_now_ist::DATE + v_settings.max_advance_days) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'TOO_FAR', 'message', format('En fazla %s gün sonrası için rezervasyon yapılabilir.', v_settings.max_advance_days));
    END IF;

    -- Kapalı gün kontrolü
    IF EXTRACT(DOW FROM p_reservation_date)::INT = ANY(v_settings.closed_weekdays)
      OR (p_reservation_date::TEXT = ANY(v_settings.closed_dates)) THEN
      RETURN jsonb_build_object('ok', false, 'code', 'CLOSED_DAY', 'message', 'Seçtiğiniz tarih rezervasyona kapalıdır.');
    END IF;

    -- Çalışma saati kontrolü
    v_slot_min := rz_time_to_minutes(p_reservation_time);
    v_open_min := rz_time_to_minutes(v_settings.open_time);
    v_close_min := rz_time_to_minutes(v_settings.close_time);
    IF v_slot_min < v_open_min OR v_slot_min >= v_close_min THEN
      RETURN jsonb_build_object('ok', false, 'code', 'OUTSIDE_HOURS', 'message', 'Seçtiğiniz saat çalışma saatlerimiz dışındadır.');
    END IF;

    -- Admin manuel kapatma kontrolü
    SELECT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(v_settings.blocked_slots) elem
      WHERE elem->>'date' = p_reservation_date::TEXT
        AND (elem->>'time' = p_reservation_time OR COALESCE(elem->>'time', '') = '')
    ) INTO v_blocked;

    IF v_blocked THEN
      RETURN jsonb_build_object('ok', false, 'code', 'SLOT_BLOCKED', 'message', 'Bu tarih veya saat özel etkinlik nedeniyle kapatılmıştır.');
    END IF;

    -- Rate limiting: aynı telefondan son 2 dakikada 3+ kayıt engeli
    SELECT COUNT(*) INTO v_recent_count
    FROM reservations
    WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
      AND created_at > now() - INTERVAL '2 minutes';

    IF v_recent_count >= 3 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'RATE_LIMITED', 'message', 'Çok fazla deneme yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.');
    END IF;

    -- Aynı telefon + aynı tarih + aynı saat mükerrer kayıt engeli
    SELECT COUNT(*) INTO v_same_slot_dup
    FROM reservations
    WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
      AND reservation_date = p_reservation_date
      AND reservation_time = p_reservation_time
      AND status IN ('pending', 'confirmed');

    IF v_same_slot_dup > 0 THEN
      RETURN jsonb_build_object('ok', false, 'code', 'DUPLICATE_SLOT', 'message', 'Bu telefon numarası ile seçtiğiniz tarih ve saatte zaten aktif bir rezervasyonunuz bulunuyor.');
    END IF;

    -- Aynı gün farklı saatte başka rezervasyon var mı (uyarı amaçlı)
    SELECT COUNT(*) INTO v_same_day_other
    FROM reservations
    WHERE regexp_replace(phone, '\D', '', 'g') = v_norm_phone
      AND reservation_date = p_reservation_date
      AND reservation_time <> p_reservation_time
      AND status IN ('pending', 'confirmed');

    -- 5. Çakışan rezervasyon kapasitesi hesabı (masada kalma süresi dahil)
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

    -- 6. Sıralı rezervasyon kodu üret (TAAM-2026-0001)
    v_code := 'TAAM-' || to_char(v_now_ist, 'YYYY') || '-' || lpad(nextval('reservation_code_seq')::TEXT, 4, '0');

    -- 7. Kaydı oluştur
    INSERT INTO reservations (
      reservation_code, full_name, phone, email, guest_count,
      reservation_date, reservation_time, note, tags, status,
      is_seen, source, idempotency_key, status_history
    ) VALUES (
      v_code, trim(p_full_name), trim(p_phone), NULLIF(trim(COALESCE(p_email, '')), ''), p_guest_count,
      p_reservation_date, p_reservation_time, COALESCE(trim(p_note), ''), COALESCE(p_tags, '{}'), 'pending',
      false, COALESCE(p_source, 'web'), NULLIF(trim(COALESCE(p_idempotency_key, '')), ''),
      jsonb_build_array(jsonb_build_object(
        'status', 'pending',
        'at', now(),
        'note', 'Müşteri tarafından oluşturuldu'
      ))
    )
    RETURNING * INTO v_inserted;

    RETURN jsonb_build_object(
      'ok', true,
      'reservation', to_jsonb(v_inserted),
      'same_day_warning', (v_same_day_other > 0)
    );
  END;
  $$ LANGUAGE plpgsql;

  GRANT EXECUTE ON FUNCTION create_reservation_safe(TEXT, TEXT, TEXT, INT, DATE, TEXT, TEXT, TEXT[], TEXT, TEXT) TO anon, authenticated;

  -- ─── 8. MÜŞTERİ KOD İLE DURUM SORGULAMA RPC ─────────────────────────────────
  CREATE OR REPLACE FUNCTION lookup_reservation_by_code(
    p_code TEXT,
    p_phone_last4 TEXT
  )
  RETURNS JSONB
  SECURITY DEFINER
  SET search_path = public
  AS $$
  DECLARE
    v_row reservations%ROWTYPE;
  BEGIN
    SELECT * INTO v_row
    FROM reservations
    WHERE upper(trim(reservation_code)) = upper(trim(p_code))
      AND right(regexp_replace(phone, '\D', '', 'g'), 4) = regexp_replace(COALESCE(p_phone_last4, ''), '\D', '', 'g')
    LIMIT 1;

    IF NOT FOUND THEN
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
        'note', v_row.note,
        'created_at', v_row.created_at
      )
    );
  END;
  $$ LANGUAGE plpgsql;

  GRANT EXECUTE ON FUNCTION lookup_reservation_by_code(TEXT, TEXT) TO anon, authenticated;

  -- ─── 9. BEKLEME LİSTESİNE KATILMA RPC ───────────────────────────────────────
  CREATE OR REPLACE FUNCTION join_reservation_waitlist(
    p_full_name TEXT,
    p_phone TEXT,
    p_email TEXT,
    p_guest_count INT,
    p_preferred_date DATE,
    p_preferred_time TEXT DEFAULT NULL,
    p_note TEXT DEFAULT ''
  )
  RETURNS JSONB
  SECURITY DEFINER
  SET search_path = public
  AS $$
  DECLARE
    v_row reservation_waitlist%ROWTYPE;
  BEGIN
    INSERT INTO reservation_waitlist (full_name, phone, email, guest_count, preferred_date, preferred_time, note)
    VALUES (trim(p_full_name), trim(p_phone), NULLIF(trim(COALESCE(p_email, '')), ''), p_guest_count, p_preferred_date, p_preferred_time, COALESCE(trim(p_note), ''))
    RETURNING * INTO v_row;

    RETURN jsonb_build_object('ok', true, 'entry', to_jsonb(v_row));
  END;
  $$ LANGUAGE plpgsql;

  GRANT EXECUTE ON FUNCTION join_reservation_waitlist(TEXT, TEXT, TEXT, INT, DATE, TEXT, TEXT) TO anon, authenticated;

  -- ─── 10. ADMIN DURUM GÜNCELLEME RPC (Kapasite kontrolü + geçmiş log) ────────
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
    IF p_new_status NOT IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show') THEN
      RETURN jsonb_build_object('ok', false, 'code', 'INVALID_STATUS', 'message', 'Geçersiz durum değeri.');
    END IF;

    SELECT * INTO v_row FROM reservations WHERE id = p_id;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'code', 'NOT_FOUND', 'message', 'Rezervasyon bulunamadı.');
    END IF;

    PERFORM pg_advisory_xact_lock(hashtext('taam_rz_' || v_row.reservation_date::TEXT));
    SELECT * INTO v_settings FROM reservation_settings WHERE id = 1;

    -- İptal / Gelmedi durumundan tekrar aktif duruma (confirmed/pending) alınıyorsa kapasite kontrolü yap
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
      admin_note = CASE WHEN length(trim(COALESCE(p_admin_note, ''))) > 0 THEN trim(p_admin_note) ELSE admin_note END,
      status_changed_at = now(),
      status_history = status_history || jsonb_build_array(jsonb_build_object(
        'from', v_row.status,
        'status', p_new_status,
        'at', now(),
        'note', COALESCE(trim(p_admin_note), ''),
        'override', p_force_override
      ))
    WHERE id = p_id
    RETURNING * INTO v_updated;

    RETURN jsonb_build_object('ok', true, 'reservation', to_jsonb(v_updated));
  END;
  $$ LANGUAGE plpgsql;

  GRANT EXECUTE ON FUNCTION update_reservation_status_safe(UUID, TEXT, TEXT, BOOLEAN) TO authenticated;

  -- ─── 11. REALTIME YAYINI ────────────────────────────────────────────────────
  DO $$
  BEGIN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'reservations'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE reservations;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'reservation_waitlist'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE reservation_waitlist;
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'reservation_settings'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE reservation_settings;
    END IF;
  END $$;

import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { DEFAULT_RESERVATION_SETTINGS } from './config';
import type {
  CreateReservationInput,
  CreateReservationResult,
  PublicOccupancyRow,
  Reservation,
  ReservationSettings,
  ReservationStatus,
  WaitlistEntry,
} from './types';
import {
  addDaysToDateStr,
  CAPACITY_OCCUPYING_STATUSES,
  getIstanbulNow,
  isDateClosed,
  isValidTurkishPhone,
  normalizeTurkishPhone,
  timeToMinutes,
} from './utils';

const LOCAL_KEYS = {
  reservations: 'taam_rz_reservations_v1',
  settings: 'taam_rz_settings_v1',
  waitlist: 'taam_rz_waitlist_v1',
  seq: 'taam_rz_seq_v1',
};

const BROADCAST_CHANNEL_NAME = 'taam_reservations_sync';

function broadcastLocalChange(event: string, payload?: unknown) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      ch.postMessage({ event, payload, ts: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore quota errors
  }
}

function isMissingRelationOrRpcError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === '42P01' ||
    err.code === '42883' ||
    err.code === 'PGRST202' ||
    err.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the function') ||
    msg.includes('could not find the table') ||
    msg.includes('schema cache')
  );
}

// ─── Ayarlar ────────────────────────────────────────────────────────────────

export async function getReservationSettings(): Promise<ReservationSettings> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('reservation_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data) {
        return {
          ...DEFAULT_RESERVATION_SETTINGS,
          ...data,
          closed_weekdays: Array.isArray(data.closed_weekdays) ? data.closed_weekdays : [],
          closed_dates: Array.isArray(data.closed_dates) ? data.closed_dates : [],
          blocked_slots: Array.isArray(data.blocked_slots) ? data.blocked_slots : [],
        };
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        console.warn('Reservation settings fetch warning:', error.message);
      }
    } catch {
      // Fallback below
    }
  }
  return {
    ...DEFAULT_RESERVATION_SETTINGS,
    ...readLocal<Partial<ReservationSettings>>(LOCAL_KEYS.settings, {}),
  };
}

export async function saveReservationSettings(
  settings: Partial<ReservationSettings>
): Promise<ReservationSettings> {
  const merged: ReservationSettings = {
    ...(await getReservationSettings()),
    ...settings,
    id: 1,
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('reservation_settings')
        .upsert(merged, { onConflict: 'id' })
        .select('*')
        .single();
      if (!error && data) {
        return data as ReservationSettings;
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        throw new Error(error.message);
      }
    } catch (err) {
      if (!isMissingRelationOrRpcError(err)) throw err;
    }
  }

  writeLocal(LOCAL_KEYS.settings, merged);
  broadcastLocalChange('settings_updated', merged);
  return merged;
}

// ─── Anonim Müsaitlik (PII olmadan) ─────────────────────────────────────────

export async function getPublicAvailability(
  startDate: string,
  endDate: string
): Promise<PublicOccupancyRow[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('get_public_reservation_availability', {
        p_start_date: startDate,
        p_end_date: endDate,
      });
      if (!error && Array.isArray(data)) {
        return data as PublicOccupancyRow[];
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        console.warn('Availability RPC warning:', error.message);
      }
    } catch {
      // Fallback below
    }
  }

  const local = readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);
  return local
    .filter(
      (r) =>
        r.reservation_date >= startDate &&
        r.reservation_date <= endDate &&
        CAPACITY_OCCUPYING_STATUSES.includes(r.status)
    )
    .map((r) => ({
      reservation_date: r.reservation_date,
      reservation_time: r.reservation_time,
      guest_count: r.guest_count,
      status: r.status,
    }));
}

// ─── Rezervasyon Oluşturma (Sunucu + Race-Condition Korumalı) ───────────────

export async function createReservation(
  input: CreateReservationInput
): Promise<CreateReservationResult> {
  // Honeypot spam koruması
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return {
      ok: false,
      code: 'SPAM_DETECTED',
      message: 'İşlem doğrulanamadı. Lütfen sayfayı yenileyip tekrar deneyin.',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      code: 'OFFLINE',
      message: 'İnternet bağlantınız kesildi. Lütfen bağlantınızı kontrol edip tekrar deneyin.',
    };
  }

  // Öncelik: sunucu tarafı API ucu (IP rate limit + Turnstile CAPTCHA + create_reservation_safe)
  if (typeof fetch !== 'undefined') {
    try {
      const resp = await fetch('/api/franchise?action=reservation-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: input.full_name.trim(),
          phone: input.phone.trim(),
          email: input.email?.trim() || '',
          guest_count: input.guest_count,
          reservation_date: input.reservation_date,
          reservation_time: input.reservation_time,
          note: input.note?.trim() || '',
          tags: input.tags || [],
          source: input.source || 'web',
          idempotency_key: input.idempotency_key,
          honeypot: input.honeypot || '',
        }),
      });

      // Yerel Vite dev sunucusunda /api bulunmuyorsa (404) doğrudan RPC / yerel yedeğe düş
      if (resp.status !== 404) {
        const payload = (await resp.json().catch(() => null)) as CreateReservationResult | null;
        if (payload && typeof payload.ok === 'boolean') {
          return payload;
        }
        return {
          ok: false,
          code: 'SERVER_ERROR',
          message: 'Sunucu hatası oluştu. Lütfen birkaç saniye sonra tekrar deneyin.',
        };
      }
    } catch {
      // Ağ hatası veya yerel dev API yok; aşağıda Supabase/yerel kontrolüne düş
    }
  }

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('create_reservation_safe', {
        p_full_name: input.full_name.trim(),
        p_phone: input.phone.trim(),
        p_email: input.email?.trim() || '',
        p_guest_count: input.guest_count,
        p_reservation_date: input.reservation_date,
        p_reservation_time: input.reservation_time,
        p_note: input.note?.trim() || '',
        p_tags: input.tags || [],
        p_source: input.source || 'web',
        p_idempotency_key: input.idempotency_key,
      });

      if (!error && data) {
        return data as CreateReservationResult;
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        return {
          ok: false,
          code: 'SERVER_ERROR',
          message: 'Sunucu hatası oluştu. Lütfen birkaç saniye sonra tekrar deneyin.',
        };
      }
    } catch {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        message: 'Sunucuya ulaşılamıyor. İnternet bağlantınızı kontrol edip tekrar deneyin.',
      };
    }
  }

  // Yerel fallback (003_reservations.sql henüz Supabase'de çalıştırılmadıysa)
  return createReservationLocalFallback(input);
}

async function createReservationLocalFallback(
  input: CreateReservationInput
): Promise<CreateReservationResult> {
  const settings = await getReservationSettings();
  const list = readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);

  // Idempotency
  const existingByKey = list.find((r) => r.idempotency_key === input.idempotency_key);
  if (existingByKey) {
    return { ok: true, reservation: existingByKey, same_day_warning: false };
  }

  if (!input.full_name || input.full_name.trim().length < 2) {
    return { ok: false, code: 'INVALID_NAME', message: 'Lütfen geçerli bir ad soyad girin.' };
  }
  if (!isValidTurkishPhone(input.phone)) {
    return { ok: false, code: 'INVALID_PHONE', message: 'Lütfen geçerli bir Türkiye telefon numarası girin.' };
  }

  const nowIst = getIstanbulNow();
  const slotMin = timeToMinutes(input.reservation_time);
  const maxDate = addDaysToDateStr(nowIst.dateStr, settings.max_advance_days);

  if (
    input.reservation_date < nowIst.dateStr ||
    (input.reservation_date === nowIst.dateStr && slotMin < nowIst.minutesSinceMidnight + settings.min_lead_minutes)
  ) {
    return {
      ok: false,
      code: 'PAST_OR_TOO_SOON',
      message: `Rezervasyon en az ${settings.min_lead_minutes} dakika öncesinden yapılabilir.`,
    };
  }
  if (input.reservation_date > maxDate) {
    return {
      ok: false,
      code: 'TOO_FAR',
      message: `En fazla ${settings.max_advance_days} gün sonrası için rezervasyon yapılabilir.`,
    };
  }
  if (isDateClosed(input.reservation_date, settings)) {
    return { ok: false, code: 'CLOSED_DAY', message: 'Seçtiğiniz tarih rezervasyona kapalıdır.' };
  }
  if (
    settings.blocked_slots.some(
      (b) => b.date === input.reservation_date && (!b.time || b.time === input.reservation_time)
    )
  ) {
    return { ok: false, code: 'SLOT_BLOCKED', message: 'Bu saat özel etkinlik nedeniyle kapatılmıştır.' };
  }

  const normPhone = normalizeTurkishPhone(input.phone);
  const twoMinAgo = Date.now() - 2 * 60 * 1000;
  const recentCount = list.filter(
    (r) => normalizeTurkishPhone(r.phone) === normPhone && new Date(r.created_at).getTime() > twoMinAgo
  ).length;
  if (recentCount >= 3) {
    return {
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Çok fazla deneme yaptınız. Lütfen birkaç dakika sonra tekrar deneyin.',
    };
  }

  const dupSameSlot = list.some(
    (r) =>
      normalizeTurkishPhone(r.phone) === normPhone &&
      r.reservation_date === input.reservation_date &&
      r.reservation_time === input.reservation_time &&
      (r.status === 'pending' || r.status === 'confirmed')
  );
  if (dupSameSlot) {
    return {
      ok: false,
      code: 'DUPLICATE_SLOT',
      message: 'Bu telefon numarası ile seçtiğiniz tarih ve saatte zaten aktif bir rezervasyonunuz bulunuyor.',
    };
  }

  const sameDayOther = list.some(
    (r) =>
      normalizeTurkishPhone(r.phone) === normPhone &&
      r.reservation_date === input.reservation_date &&
      r.reservation_time !== input.reservation_time &&
      (r.status === 'pending' || r.status === 'confirmed')
  );

  const occupied = list
    .filter(
      (r) =>
        r.reservation_date === input.reservation_date &&
        CAPACITY_OCCUPYING_STATUSES.includes(r.status) &&
        Math.abs(timeToMinutes(r.reservation_time) - slotMin) < settings.dining_duration_minutes
    )
    .reduce((sum, r) => sum + r.guest_count, 0);

  if (occupied + input.guest_count > settings.hourly_capacity) {
    return {
      ok: false,
      code: 'CAPACITY_FULL',
      remaining: Math.max(0, settings.hourly_capacity - occupied),
      message: 'Bu saat az önce doldu, lütfen başka bir saat seçin.',
    };
  }

  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const randBytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randBytes);
  } else {
    for (let i = 0; i < 6; i++) randBytes[i] = Math.floor(Math.random() * 256);
  }
  const token = Array.from(randBytes, (b) => alphabet[b % alphabet.length]).join('');
  const code = `TAAM-${nowIst.year}-${token}`;
  const nowIso = new Date().toISOString();

  const created: Reservation = {
    id: crypto.randomUUID ? crypto.randomUUID() : `rz-${Date.now()}`,
    reservation_code: code,
    full_name: input.full_name.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
    guest_count: input.guest_count,
    reservation_date: input.reservation_date,
    reservation_time: input.reservation_time,
    note: input.note?.trim() || '',
    tags: input.tags || [],
    status: 'pending',
    is_seen: false,
    source: input.source || 'web',
    admin_note: '',
    status_history: [{ status: 'pending', at: nowIso, note: 'Müşteri tarafından oluşturuldu' }],
    idempotency_key: input.idempotency_key,
    created_at: nowIso,
    updated_at: nowIso,
    status_changed_at: nowIso,
  };

  writeLocal(LOCAL_KEYS.reservations, [created, ...list]);
  broadcastLocalChange('reservation_inserted', created);

  return { ok: true, reservation: created, same_day_warning: sameDayOther };
}

// ─── Müşteri Kod ile Sorgulama ──────────────────────────────────────────────

export async function lookupReservationByCode(
  code: string,
  phoneLast4: string
): Promise<{ ok: boolean; reservation?: Partial<Reservation>; message?: string }> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('lookup_reservation_by_code', {
        p_code: code.trim(),
        p_phone_last4: phoneLast4.replace(/\D/g, ''),
      });
      if (!error && data) {
        return data as { ok: boolean; reservation?: Partial<Reservation>; message?: string };
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        return { ok: false, message: 'Sorgulama sırasında hata oluştu.' };
      }
    } catch {
      return { ok: false, message: 'Sunucuya ulaşılamıyor.' };
    }
  }

  const list = readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);
  const cleanCode = code.trim().toUpperCase();
  const cleanLast4 = phoneLast4.replace(/\D/g, '');
  const found = list.find(
    (r) =>
      r.reservation_code.toUpperCase() === cleanCode &&
      r.phone.replace(/\D/g, '').endsWith(cleanLast4)
  );
  if (!found) {
    return {
      ok: false,
      message: 'Rezervasyon bulunamadı. Lütfen kodu ve telefonun son 4 hanesini kontrol edin.',
    };
  }
  return { ok: true, reservation: found };
}

// ─── Bekleme Listesi ────────────────────────────────────────────────────────

export async function joinWaitlist(payload: {
  full_name: string;
  phone: string;
  email?: string;
  guest_count: number;
  preferred_date: string;
  preferred_time?: string;
  note?: string;
}): Promise<{ ok: boolean; entry?: WaitlistEntry; message?: string }> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('join_reservation_waitlist', {
        p_full_name: payload.full_name.trim(),
        p_phone: payload.phone.trim(),
        p_email: payload.email?.trim() || '',
        p_guest_count: payload.guest_count,
        p_preferred_date: payload.preferred_date,
        p_preferred_time: payload.preferred_time || null,
        p_note: payload.note?.trim() || '',
      });
      if (!error && data) {
        return data as { ok: boolean; entry?: WaitlistEntry; message?: string };
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        return { ok: false, message: 'Bekleme listesine eklenirken hata oluştu.' };
      }
    } catch {
      return { ok: false, message: 'Sunucuya ulaşılamıyor.' };
    }
  }

  const list = readLocal<WaitlistEntry[]>(LOCAL_KEYS.waitlist, []);
  const entry: WaitlistEntry = {
    id: crypto.randomUUID ? crypto.randomUUID() : `wl-${Date.now()}`,
    full_name: payload.full_name.trim(),
    phone: payload.phone.trim(),
    email: payload.email?.trim() || null,
    guest_count: payload.guest_count,
    preferred_date: payload.preferred_date,
    preferred_time: payload.preferred_time || null,
    note: payload.note?.trim() || '',
    status: 'waiting',
    created_at: new Date().toISOString(),
  };
  writeLocal(LOCAL_KEYS.waitlist, [entry, ...list]);
  broadcastLocalChange('waitlist_inserted', entry);
  return { ok: true, entry };
}

// ─── Admin Sorguları (Listeleme, Durum Güncelleme, Okundu, Bekleme Listesi) ─

export async function getAdminReservations(): Promise<Reservation[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        return data as Reservation[];
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        console.warn('Admin reservations fetch warning:', error.message);
      }
    } catch {
      // Fallback below
    }
  }
  return readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);
}

export async function markReservationSeen(id: string): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from('reservations')
        .update({ is_seen: true })
        .eq('id', id);
      if (!error) return;
      if (!isMissingRelationOrRpcError(error)) throw new Error(error.message);
    } catch (err) {
      if (!isMissingRelationOrRpcError(err)) throw err;
    }
  }
  const list = readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);
  const updated = list.map((r) => (r.id === id ? { ...r, is_seen: true } : r));
  writeLocal(LOCAL_KEYS.reservations, updated);
  broadcastLocalChange('reservation_updated', { id, is_seen: true });
}

export async function markAllReservationsSeen(): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from('reservations')
        .update({ is_seen: true })
        .eq('is_seen', false);
      if (!error) return;
      if (!isMissingRelationOrRpcError(error)) throw new Error(error.message);
    } catch (err) {
      if (!isMissingRelationOrRpcError(err)) throw err;
    }
  }
  const list = readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);
  writeLocal(
    LOCAL_KEYS.reservations,
    list.map((r) => ({ ...r, is_seen: true }))
  );
  broadcastLocalChange('reservations_all_seen');
}

export async function updateReservationStatus(
  id: string,
  newStatus: ReservationStatus,
  adminNote = '',
  forceOverride = false
): Promise<{
  ok: boolean;
  reservation?: Reservation;
  code?: string;
  remaining?: number;
  message?: string;
}> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.rpc('update_reservation_status_safe', {
        p_id: id,
        p_new_status: newStatus,
        p_admin_note: adminNote,
        p_force_override: forceOverride,
      });
      if (!error && data) {
        return data as {
          ok: boolean;
          reservation?: Reservation;
          code?: string;
          remaining?: number;
          message?: string;
        };
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        return { ok: false, message: error.message };
      }
    } catch {
      return { ok: false, message: 'Sunucuya ulaşılamıyor.' };
    }
  }

  // Local fallback with same capacity-check & override logic
  const settings = await getReservationSettings();
  const list = readLocal<Reservation[]>(LOCAL_KEYS.reservations, []);
  const target = list.find((r) => r.id === id);
  if (!target) return { ok: false, message: 'Rezervasyon bulunamadı.' };

  if (
    (target.status === 'cancelled' || target.status === 'no_show') &&
    (newStatus === 'confirmed' || newStatus === 'pending') &&
    !forceOverride
  ) {
    const slotMin = timeToMinutes(target.reservation_time);
    const occupied = list
      .filter(
        (r) =>
          r.id !== target.id &&
          r.reservation_date === target.reservation_date &&
          CAPACITY_OCCUPYING_STATUSES.includes(r.status) &&
          Math.abs(timeToMinutes(r.reservation_time) - slotMin) < settings.dining_duration_minutes
      )
      .reduce((sum, r) => sum + r.guest_count, 0);

    if (occupied + target.guest_count > settings.hourly_capacity) {
      return {
        ok: false,
        code: 'OVERRIDE_REQUIRED',
        remaining: Math.max(0, settings.hourly_capacity - occupied),
        message: 'Bu saat şu an dolu. Kapasiteyi aşarak yine de onaylamak istiyor musunuz?',
      };
    }
  }

  const nowIso = new Date().toISOString();
  const updatedRow: Reservation = {
    ...target,
    status: newStatus,
    is_seen: true,
    admin_note: adminNote.trim() || target.admin_note || '',
    updated_at: nowIso,
    status_changed_at: nowIso,
    status_history: [
      ...(target.status_history || []),
      {
        from: target.status,
        status: newStatus,
        at: nowIso,
        note: adminNote.trim(),
        override: forceOverride,
      },
    ],
  };

  writeLocal(
    LOCAL_KEYS.reservations,
    list.map((r) => (r.id === id ? updatedRow : r))
  );
  broadcastLocalChange('reservation_updated', updatedRow);
  return { ok: true, reservation: updatedRow };
}

export async function getAdminWaitlist(): Promise<WaitlistEntry[]> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('reservation_waitlist')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        return data as WaitlistEntry[];
      }
      if (error && !isMissingRelationOrRpcError(error)) {
        console.warn('Waitlist fetch warning:', error.message);
      }
    } catch {
      // Fallback below
    }
  }
  return readLocal<WaitlistEntry[]>(LOCAL_KEYS.waitlist, []);
}

export async function updateWaitlistStatus(
  id: string,
  status: WaitlistEntry['status']
): Promise<void> {
  if (isSupabaseConfigured) {
    try {
      const { error } = await supabase
        .from('reservation_waitlist')
        .update({ status })
        .eq('id', id);
      if (!error) return;
      if (!isMissingRelationOrRpcError(error)) throw new Error(error.message);
    } catch (err) {
      if (!isMissingRelationOrRpcError(err)) throw err;
    }
  }
  const list = readLocal<WaitlistEntry[]>(LOCAL_KEYS.waitlist, []);
  writeLocal(
    LOCAL_KEYS.waitlist,
    list.map((w) => (w.id === id ? { ...w, status } : w))
  );
  broadcastLocalChange('waitlist_updated', { id, status });
}

// ─── Gerçek Zamanlı Abonelik (Supabase Realtime + Local BroadcastChannel) ───

export function subscribeToReservationChanges(handlers: {
  onNewReservation?: (reservation?: Reservation) => void;
  onAnyChange?: () => void;
}): () => void {
  const cleanups: (() => void)[] = [];

  if (isSupabaseConfigured) {
    const channel = supabase
      .channel(`taam-rz-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'reservations' },
        (payload) => {
          handlers.onNewReservation?.(payload.new as Reservation);
          handlers.onAnyChange?.();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'reservations' },
        () => {
          handlers.onAnyChange?.();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservation_waitlist' },
        () => {
          handlers.onAnyChange?.();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservation_settings' },
        () => {
          handlers.onAnyChange?.();
        }
      )
      .subscribe();

    cleanups.push(() => {
      supabase.removeChannel(channel);
    });
  }

  // Yerel sekmeler arası anlık senkronizasyon (BroadcastChannel + storage)
  if (typeof BroadcastChannel !== 'undefined') {
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    bc.onmessage = (ev) => {
      if (ev.data?.event === 'reservation_inserted') {
        handlers.onNewReservation?.(ev.data.payload as Reservation);
      }
      handlers.onAnyChange?.();
    };
    cleanups.push(() => bc.close());
  }

  return () => {
    cleanups.forEach((fn) => fn());
  };
}

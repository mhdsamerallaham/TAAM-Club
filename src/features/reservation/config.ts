/**
 * TAAM Club — Rezervasyon Sistemi Merkezi Konfigürasyonu
 * Restoran WhatsApp numarasını .env.local dosyasında VITE_RESTAURANT_WHATSAPP olarak
 * veya doğrudan Admin Panel -> Rezervasyonlar -> Ayarlar ekranından güncelleyebilirsiniz.
 */
import type { ReservationSettings } from './types';

/**
 * Müşteri arayüzünde rezervasyon butonlarını tek yerden açıp kapatmak için bayrak.
 * Restoranda kurulum tamamlandığında `true` yapmanız yeterlidir.
 */
export const RESERVATIONS_PUBLIC_ENABLED = false;

export const RESERVATION_CONFIG = {
  restaurantName: 'TAAM Club',
  timezone: 'Europe/Istanbul',
  /**
   * Restoranın WhatsApp numarası (ülke kodu dahil, başında + olmadan, örn: 905321234567)
   * .env üzerinden VITE_RESTAURANT_WHATSAPP ile değiştirilebilir.
   */
  whatsappNumber:
    (import.meta.env.VITE_RESTAURANT_WHATSAPP as string | undefined)?.replace(/\D/g, '') ||
    '905393891537',
  mapsUrl: 'https://maps.app.goo.gl/8Gx14NSJN14ifuhcA',
  address: 'Mevlana Mah. 881. Sk. No:13 (TEM Cadde AVM), Gaziosmanpaşa / İstanbul',
};

export const DEFAULT_RESERVATION_SETTINGS: ReservationSettings = {
  id: 1,
  hourly_capacity: 40, // Varsayılan saatlik toplam kişi kapasitesi [KAPASİTE]
  max_guests_per_reservation: 10,
  slot_interval_minutes: 30,
  dining_duration_minutes: 90,
  min_lead_minutes: 120,
  max_advance_days: 30,
  pending_alert_minutes: 30,
  open_time: '08:00',
  close_time: '23:00',
  closed_weekdays: [],
  closed_dates: [],
  blocked_slots: [],
  whatsapp_number: RESERVATION_CONFIG.whatsappNumber,
};

export const QUICK_NOTE_TAGS = [
  { id: 'dogum_gunu', emoji: '🎂', label: 'Doğum günü' },
  { id: 'bebek_sandalyesi', emoji: '👶', label: 'Bebek sandalyesi' },
  { id: 'alerji', emoji: '🌿', label: 'Alerji' },
  { id: 'cam_kenari', emoji: '🪟', label: 'Cam kenarı' },
] as const;

export const RECOMMENDED_SLOTS = ['13:00', '19:00', '19:30', '20:00'];

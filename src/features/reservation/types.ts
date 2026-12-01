export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'no_show';

export interface ReservationStatusHistoryItem {
  from?: ReservationStatus;
  status: ReservationStatus;
  at: string;
  note?: string;
  override?: boolean;
}

export interface Reservation {
  id: string;
  reservation_code: string;
  full_name: string;
  phone: string;
  email?: string | null;
  guest_count: number;
  reservation_date: string; // YYYY-MM-DD (Europe/Istanbul)
  reservation_time: string; // HH:MM
  note?: string;
  tags: string[];
  status: ReservationStatus;
  is_seen: boolean;
  source: string;
  admin_note?: string;
  status_history?: ReservationStatusHistoryItem[];
  idempotency_key?: string | null;
  created_at: string;
  updated_at: string;
  status_changed_at: string;
}

export interface BlockedSlot {
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM (boşsa tüm gün kapalı)
  reason?: string;
}

export interface ReservationSettings {
  id: number;
  hourly_capacity: number;
  max_guests_per_reservation: number;
  slot_interval_minutes: number;
  dining_duration_minutes: number;
  min_lead_minutes: number;
  max_advance_days: number;
  pending_alert_minutes: number;
  open_time: string;
  close_time: string;
  closed_weekdays: number[]; // 0=Pazar ... 6=Cumartesi
  closed_dates: string[];
  blocked_slots: BlockedSlot[];
  whatsapp_number: string;
  updated_at?: string;
}

export interface PublicOccupancyRow {
  reservation_date: string;
  reservation_time: string;
  guest_count: number;
  status: ReservationStatus;
}

export type SlotState = 'available' | 'limited' | 'full' | 'past' | 'blocked';

export interface SlotAvailability {
  time: string;
  occupied: number;
  remaining: number;
  capacity: number;
  state: SlotState;
  recommended: boolean;
  reason?: string;
}

export type DayState = 'available' | 'limited' | 'full' | 'closed' | 'past';

export interface DayAvailability {
  date: string; // YYYY-MM-DD
  state: DayState;
  availableSlotCount: number;
  totalSlotCount: number;
}

export interface WaitlistEntry {
  id: string;
  full_name: string;
  phone: string;
  email?: string | null;
  guest_count: number;
  preferred_date: string;
  preferred_time?: string | null;
  note?: string;
  status: 'waiting' | 'notified' | 'converted' | 'dismissed';
  created_at: string;
}

export interface CreateReservationInput {
  full_name: string;
  phone: string;
  email?: string;
  guest_count: number;
  reservation_date: string;
  reservation_time: string;
  note?: string;
  tags: string[];
  source?: string;
  idempotency_key: string;
  honeypot?: string;
}

export interface CreateReservationResult {
  ok: boolean;
  reservation?: Reservation;
  same_day_warning?: boolean;
  code?: string;
  remaining?: number;
  message?: string;
}

import { RESERVATION_CONFIG, RECOMMENDED_SLOTS } from './config';
import type {
  DayAvailability,
  PublicOccupancyRow,
  Reservation,
  ReservationSettings,
  ReservationStatus,
  SlotAvailability,
} from './types';

// ─── Europe/Istanbul Saat Dilimi Yardımcıları (DST güvenli) ─────────────────

export function getIstanbulNow(): {
  dateStr: string;
  timeStr: string;
  minutesSinceMidnight: number;
  year: number;
  month: number; // 1-12
  day: number;
} {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: RESERVATION_CONFIG.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour === '24' ? '0' : parts.hour);
  const minute = Number(parts.minute);

  return {
    dateStr: `${parts.year}-${parts.month}-${parts.day}`,
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    minutesSinceMidnight: hour * 60 + minute,
    year,
    month,
    day,
  };
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getWeekdayOfDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Pazar ... 6=Cumartesi
}

export function formatTurkishDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: RESERVATION_CONFIG.timezone,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(dt);
}

export function formatShortTurkishDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: RESERVATION_CONFIG.timezone,
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  }).format(dt);
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// ─── TR Telefon Maskeleme & Doğrulama ───────────────────────────────────────

export function normalizeTurkishPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length >= 12) return digits.slice(0, 12);
  if (digits.startsWith('0') && digits.length >= 11) return `9${digits.slice(0, 11)}`;
  if (digits.startsWith('5') && digits.length >= 10) return `90${digits.slice(0, 10)}`;
  return digits;
}

export function formatTurkishPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90')) digits = `0${digits.slice(2)}`;
  if (digits.length > 0 && !digits.startsWith('0')) digits = `0${digits}`;
  digits = digits.slice(0, 11);

  if (digits.length <= 1) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 1)} (${digits.slice(1)}`;
  if (digits.length <= 7) return `${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4, 7)} ${digits.slice(7)}`;
  }
  return `${digits.slice(0, 1)} (${digits.slice(1, 4)}) ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
}

export function isValidTurkishPhone(raw: string): boolean {
  const norm = normalizeTurkishPhone(raw);
  return /^905\d{9}$/.test(norm);
}

// ─── Kapasite & Müsaitlik Hesaplama Motoru ──────────────────────────────────

export const CAPACITY_OCCUPYING_STATUSES: ReservationStatus[] = [
  'pending',
  'confirmed',
  'completed',
];

export function generateTimeSlots(settings: ReservationSettings): string[] {
  const start = timeToMinutes(settings.open_time);
  const end = timeToMinutes(settings.close_time);
  const step = Math.max(15, settings.slot_interval_minutes || 30);
  const slots: string[] = [];
  for (let m = start; m < end; m += step) {
    slots.push(minutesToTime(m));
  }
  return slots;
}

export function isDateClosed(dateStr: string, settings: ReservationSettings): boolean {
  const weekday = getWeekdayOfDateStr(dateStr);
  if (settings.closed_weekdays.includes(weekday)) return true;
  if (settings.closed_dates.includes(dateStr)) return true;
  if (settings.blocked_slots.some((b) => b.date === dateStr && (!b.time || b.time === ''))) {
    return true;
  }
  return false;
}

export function computeSlotAvailability(
  dateStr: string,
  guestCount: number,
  occupancy: PublicOccupancyRow[],
  settings: ReservationSettings
): SlotAvailability[] {
  const nowIst = getIstanbulNow();
  const isToday = dateStr === nowIst.dateStr;
  const isPastDay = dateStr < nowIst.dateStr;
  const closedDay = isDateClosed(dateStr, settings);
  const slots = generateTimeSlots(settings);
  const dayRows = occupancy.filter(
    (r) => r.reservation_date === dateStr && CAPACITY_OCCUPYING_STATUSES.includes(r.status)
  );

  return slots.map((time) => {
    const slotMin = timeToMinutes(time);
    const recommended = RECOMMENDED_SLOTS.includes(time);

    const blockedEntry = settings.blocked_slots.find(
      (b) => b.date === dateStr && (!b.time || b.time === time)
    );

    // Çakışan rezervasyonların toplam kişi sayısı (masada kalma süresi dahil)
    const occupied = dayRows.reduce((sum, row) => {
      const rowMin = timeToMinutes(row.reservation_time);
      return Math.abs(rowMin - slotMin) < settings.dining_duration_minutes
        ? sum + row.guest_count
        : sum;
    }, 0);

    const remaining = Math.max(0, settings.hourly_capacity - occupied);

    if (isPastDay || (isToday && slotMin < nowIst.minutesSinceMidnight + settings.min_lead_minutes)) {
      return {
        time,
        occupied,
        remaining,
        capacity: settings.hourly_capacity,
        state: 'past',
        recommended,
        reason: 'Hazırlık süresi geçti',
      };
    }

    if (closedDay || blockedEntry) {
      return {
        time,
        occupied,
        remaining: 0,
        capacity: settings.hourly_capacity,
        state: 'blocked',
        recommended,
        reason: blockedEntry?.reason || 'Kapalı',
      };
    }

    if (remaining < guestCount) {
      return {
        time,
        occupied,
        remaining,
        capacity: settings.hourly_capacity,
        state: 'full',
        recommended,
        reason: 'Dolu',
      };
    }

    const lowThreshold = Math.max(guestCount + 2, Math.ceil(settings.hourly_capacity * 0.25));
    const state = remaining <= lowThreshold ? 'limited' : 'available';

    return {
      time,
      occupied,
      remaining,
      capacity: settings.hourly_capacity,
      state,
      recommended,
    };
  });
}

export function computeDayAvailability(
  dateStr: string,
  guestCount: number,
  occupancy: PublicOccupancyRow[],
  settings: ReservationSettings
): DayAvailability {
  const nowIst = getIstanbulNow();
  const maxDateStr = addDaysToDateStr(nowIst.dateStr, settings.max_advance_days);

  if (dateStr < nowIst.dateStr || dateStr > maxDateStr) {
    return { date: dateStr, state: 'past', availableSlotCount: 0, totalSlotCount: 0 };
  }

  if (isDateClosed(dateStr, settings)) {
    return { date: dateStr, state: 'closed', availableSlotCount: 0, totalSlotCount: 0 };
  }

  const slots = computeSlotAvailability(dateStr, guestCount, occupancy, settings);
  const nonPastSlots = slots.filter((s) => s.state !== 'past');
  const openSlots = nonPastSlots.filter((s) => s.state === 'available' || s.state === 'limited');

  if (nonPastSlots.length === 0) {
    return { date: dateStr, state: 'past', availableSlotCount: 0, totalSlotCount: 0 };
  }

  if (openSlots.length === 0) {
    return {
      date: dateStr,
      state: 'full',
      availableSlotCount: 0,
      totalSlotCount: nonPastSlots.length,
    };
  }

  const limitedRatio = openSlots.length / nonPastSlots.length;
  const allLimited = openSlots.every((s) => s.state === 'limited');

  return {
    date: dateStr,
    state: limitedRatio <= 0.35 || allLimited ? 'limited' : 'available',
    availableSlotCount: openSlots.length,
    totalSlotCount: nonPastSlots.length,
  };
}

export function findAlternativeSlots(
  targetTime: string,
  slots: SlotAvailability[],
  count = 3
): SlotAvailability[] {
  const targetMin = timeToMinutes(targetTime);
  return slots
    .filter((s) => s.state === 'available' || s.state === 'limited')
    .sort((a, b) => Math.abs(timeToMinutes(a.time) - targetMin) - Math.abs(timeToMinutes(b.time) - targetMin))
    .slice(0, count);
}

// ─── WhatsApp Mesaj Şablonları ──────────────────────────────────────────────

function resolveRestaurantWhatsAppNumber(raw?: string): string {
  const cleaned = (raw || '').replace(/\D/g, '');
  if (cleaned.length >= 10) {
    return normalizeTurkishPhone(cleaned);
  }
  const fallback = RESERVATION_CONFIG.whatsappNumber.replace(/\D/g, '');
  return fallback.length >= 10 ? normalizeTurkishPhone(fallback) : '905393891537';
}

export function buildCustomerWhatsAppUrl(
  reservation: Pick<
    Reservation,
    'reservation_code' | 'full_name' | 'guest_count' | 'reservation_date' | 'reservation_time' | 'note' | 'tags'
  >,
  restaurantWhatsapp?: string
): string {
  const targetPhone = resolveRestaurantWhatsAppNumber(restaurantWhatsapp);
  const formattedDate = formatTurkishDate(reservation.reservation_date);
  const noteParts: string[] = [];
  if (reservation.tags && reservation.tags.length > 0) {
    noteParts.push(reservation.tags.join(', '));
  }
  if (reservation.note?.trim()) {
    noteParts.push(reservation.note.trim());
  }
  const fullNote = noteParts.length > 0 ? noteParts.join(' • ') : 'Belirtilmedi';

  const message = [
    'Merhaba TAAM Club 👋',
    'Rezervasyon talebim:',
    `📌 Kod: ${reservation.reservation_code}`,
    `👤 Ad Soyad: ${reservation.full_name}`,
    `👥 Kişi: ${reservation.guest_count}`,
    `📅 Tarih: ${formattedDate}`,
    `🕗 Saat: ${reservation.reservation_time}`,
    `📝 Not: ${fullNote}`,
    'Onaylar mısınız? Teşekkürler 🙏',
  ].join('\n');

  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
}

export function buildLargeGroupWhatsAppUrl(restaurantWhatsapp?: string): string {
  const targetPhone = resolveRestaurantWhatsAppNumber(restaurantWhatsapp);
  const message =
    'Merhaba TAAM Club 👋\n10 kişi üzeri grup rezervasyonu hakkında bilgi ve müsaitlik almak istiyorum. Yardımcı olabilir misiniz? 🙏';
  return `https://wa.me/${targetPhone}?text=${encodeURIComponent(message)}`;
}

export function buildAdminToCustomerWhatsAppUrl(
  reservation: Reservation,
  template: 'confirm' | 'cancel' | 'reminder'
): string {
  const customerPhone = normalizeTurkishPhone(reservation.phone);
  const formattedDate = formatTurkishDate(reservation.reservation_date);

  let message = '';
  if (template === 'confirm') {
    message = [
      `Merhaba ${reservation.full_name} 👋`,
      `TAAM Club rezervasyonunuz ONAYLANDI ✅`,
      `📌 Kod: ${reservation.reservation_code}`,
      `👥 Kişi: ${reservation.guest_count}`,
      `📅 Tarih: ${formattedDate}`,
      `🕗 Saat: ${reservation.reservation_time}`,
      `📍 Adres: ${RESERVATION_CONFIG.mapsUrl}`,
      'Sizi ağırlamaktan mutluluk duyacağız! 🍔✨',
    ].join('\n');
  } else if (template === 'cancel') {
    message = [
      `Merhaba ${reservation.full_name},`,
      `📌 ${reservation.reservation_code} kodlu (${formattedDate}, ${reservation.reservation_time}) TAAM Club rezervasyonunuz iptal edilmiştir.`,
      reservation.admin_note ? `📝 Not: ${reservation.admin_note}` : '',
      'Farklı bir gün ve saatte sizi ağırlamaktan mutluluk duyarız.',
    ]
      .filter(Boolean)
      .join('\n');
  } else {
    message = [
      `Merhaba ${reservation.full_name} 👋`,
      `TAAM Club rezervasyonunuzu hatırlatmak isteriz:`,
      `📌 Kod: ${reservation.reservation_code}`,
      `📅 Tarih: ${formattedDate}`,
      `🕗 Saat: ${reservation.reservation_time} (${reservation.guest_count} kişi)`,
      `📍 Konum: ${RESERVATION_CONFIG.mapsUrl}`,
      'Görüşmek üzere! ✨',
    ].join('\n');
  }

  return `https://wa.me/${customerPhone}?text=${encodeURIComponent(message)}`;
}

export function buildWaitlistNotifyWhatsAppUrl(
  fullName: string,
  phone: string,
  dateStr: string,
  timeStr?: string | null
): string {
  const customerPhone = normalizeTurkishPhone(phone);
  const formattedDate = formatTurkishDate(dateStr);
  const message = [
    `Merhaba ${fullName} 👋`,
    `TAAM Club bekleme listenizde yer açıldı! 🎉`,
    `📅 Tarih: ${formattedDate}${timeStr ? ` • 🕗 ${timeStr}` : ''}`,
    'Rezervasyonunuzu kesinleştirmek isterseniz bu mesaja yanıt verebilirsiniz. 🙏',
  ].join('\n');
  return `https://wa.me/${customerPhone}?text=${encodeURIComponent(message)}`;
}

// ─── Takvime Ekle (.ics + Google Calendar) ──────────────────────────────────

export function buildGoogleCalendarUrl(reservation: Reservation, durationMinutes = 90): string {
  const [y, m, d] = reservation.reservation_date.split('-').map(Number);
  const startMin = timeToMinutes(reservation.reservation_time);
  const endMin = startMin + durationMinutes;

  const pad = (n: number) => String(n).padStart(2, '0');
  const startStr = `${y}${pad(m)}${pad(d)}T${pad(Math.floor(startMin / 60))}${pad(startMin % 60)}00`;
  const endStr = `${y}${pad(m)}${pad(d)}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `TAAM Club Rezervasyon (${reservation.reservation_code})`,
    dates: `${startStr}/${endStr}`,
    ctz: RESERVATION_CONFIG.timezone,
    details: `TAAM Club Masa Rezervasyonu\nKod: ${reservation.reservation_code}\nKişi: ${reservation.guest_count}\nNot: ${reservation.note || '-'}`,
    location: RESERVATION_CONFIG.address,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadReservationIcs(reservation: Reservation, durationMinutes = 90): void {
  const [y, m, d] = reservation.reservation_date.split('-').map(Number);
  const startMin = timeToMinutes(reservation.reservation_time);
  const endMin = startMin + durationMinutes;
  const pad = (n: number) => String(n).padStart(2, '0');
  const dtStart = `${y}${pad(m)}${pad(d)}T${pad(Math.floor(startMin / 60))}${pad(startMin % 60)}00`;
  const dtEnd = `${y}${pad(m)}${pad(d)}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//TAAM Club//Reservation//TR',
    'BEGIN:VEVENT',
    `UID:${reservation.reservation_code}@taamclub.com`,
    `DTSTART;TZID=Europe/Istanbul:${dtStart}`,
    `DTEND;TZID=Europe/Istanbul:${dtEnd}`,
    `SUMMARY:TAAM Club Rezervasyon (${reservation.reservation_code})`,
    `DESCRIPTION:Kişi: ${reservation.guest_count} | Kod: ${reservation.reservation_code}`,
    `LOCATION:${RESERVATION_CONFIG.address}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${reservation.reservation_code}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Velvet Reservation Zil Sesi (00:43–00:52, 1 dk veya onaya kadar döngü) ──

const BELL_AUDIO_SRC = '/audio/velvet-reservation-bell.mp3';

let bellAudio: HTMLAudioElement | null = null;
let bellAutoStopTimer: number | null = null;

function getBellAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!bellAudio) {
    bellAudio = new Audio(BELL_AUDIO_SRC);
    bellAudio.preload = 'auto';
    bellAudio.volume = 1.0;
  }
  return bellAudio;
}

export function unlockNotificationAudio(): boolean {
  try {
    const audio = getBellAudio();
    if (!audio) return false;
    // Kısa sessiz play/pause ile tarayıcı autoplay kilidini aç
    audio.muted = true;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      }).catch(() => {
        audio.muted = false;
      });
    } else {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
    }
    return true;
  } catch {
    return false;
  }
}

export function stopReservationBell(): void {
  if (bellAutoStopTimer !== null) {
    window.clearTimeout(bellAutoStopTimer);
    bellAutoStopTimer = null;
  }
  if (bellAudio) {
    try {
      bellAudio.pause();
      bellAudio.currentTime = 0;
      bellAudio.loop = false;
    } catch {
      // Ignore audio reset errors
    }
  }
}

/**
 * Velvet_Reservation (00:43–00:52) zil sesini 1 dakika boyunca veya
 * admin rezervasyonu onaylayana/okundu yapana kadar döngüde çalar.
 */
export function startReservationBellLoop(
  maxDurationMs = 60_000,
  onStopped?: () => void
): boolean {
  try {
    const audio = getBellAudio();
    if (!audio) return false;

    stopReservationBell();
    audio.muted = false;
    audio.loop = true;
    audio.currentTime = 0;
    void audio.play().catch(() => null);

    bellAutoStopTimer = window.setTimeout(() => {
      stopReservationBell();
      onStopped?.();
    }, maxDurationMs);

    return true;
  } catch {
    return false;
  }
}

/**
 * Test amaçlı Velvet_Reservation (00:43–00:52) klibini bir kez çalar.
 */
export function playReservationBell(onEnded?: () => void): boolean {
  try {
    const audio = getBellAudio();
    if (!audio) return false;

    stopReservationBell();
    audio.muted = false;
    audio.loop = false;
    audio.currentTime = 0;
    audio.onended = () => {
      onEnded?.();
    };
    void audio.play().catch(() => null);
    return true;
  } catch {
    return false;
  }
}

export function getStatusMeta(status: ReservationStatus): {
  label: string;
  badgeClass: string;
  rowClass: string;
} {
  switch (status) {
    case 'pending':
      return {
        label: 'Beklemede',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        rowClass: 'bg-white',
      };
    case 'confirmed':
      return {
        label: 'Onaylandı',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        rowClass: 'bg-white',
      };
    case 'completed':
      return {
        label: 'Tamamlandı',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
        rowClass: 'bg-slate-50/60',
      };
    case 'no_show':
      return {
        label: 'Gelmedi',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        rowClass: 'bg-slate-50/70 opacity-85',
      };
    case 'cancelled':
      return {
        label: 'İptal',
        badgeClass: 'bg-gray-200 text-gray-600 border-gray-300',
        rowClass: 'bg-gray-100/80 text-gray-500 opacity-75',
      };
  }
}

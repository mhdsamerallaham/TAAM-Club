import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_RESERVATION_SETTINGS, QUICK_NOTE_TAGS } from './config';
import {
  createReservation,
  getPublicAvailability,
  getReservationSettings,
  joinWaitlist,
  subscribeToReservationChanges,
} from './api';
import { useReservationModalStore } from './store';
import type { PublicOccupancyRow, Reservation, ReservationSettings, SlotAvailability } from './types';
import {
  addDaysToDateStr,
  buildCustomerWhatsAppUrl,
  buildGoogleCalendarUrl,
  buildLargeGroupWhatsAppUrl,
  computeDayAvailability,
  computeSlotAvailability,
  downloadReservationIcs,
  findAlternativeSlots,
  formatShortTurkishDate,
  formatTurkishDate,
  formatTurkishPhoneInput,
  getIstanbulNow,
  isValidTurkishPhone,
  timeToMinutes,
} from './utils';
import './reservation.css';

const WEEKDAY_HEADERS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];

function getMonthCalendarCells(year: number, month: number): (string | null)[] {
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const totalDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array(startOffset).fill(null);
  for (let d = 1; d <= totalDays; d++) {
    cells.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return cells;
}

function formatMonthTitle(year: number, month: number): string {
  const dt = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
  return new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(dt);
}

export default function ReservationModal() {
  const { isOpen, closeModal } = useReservationModalStore();
  const istNow = useMemo(() => getIstanbulNow(), []);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 'success' | 'waitlist'>(1);
  const [settings, setSettings] = useState<ReservationSettings>(DEFAULT_RESERVATION_SETTINGS);
  const [occupancy, setOccupancy] = useState<PublicOccupancyRow[]>([]);
  const [loadingAvail, setLoadingAvail] = useState(false);

  // Form verileri (adımlar arasında korunur)
  const [guestCount, setGuestCount] = useState<number>(2);
  const [isLargeGroup, setIsLargeGroup] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(istNow.dateStr);
  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>({
    year: istNow.year,
    month: istNow.month,
  });
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  // İşlem durumları
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [alternatives, setAlternatives] = useState<SlotAvailability[]>([]);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);
  const [sameDayWarning, setSameDayWarning] = useState(false);
  const [waPopupBlocked, setWaPopupBlocked] = useState(false);
  const [waitlistSuccess, setWaitlistSuccess] = useState(false);

  const idempotencyKeyRef = useRef<string>('');
  const bodyRef = useRef<HTMLDivElement | null>(null);

  const refreshAvailability = useCallback(async () => {
    try {
      const s = await getReservationSettings();
      setSettings(s);
      const now = getIstanbulNow();
      const end = addDaysToDateStr(now.dateStr, Math.max(s.max_advance_days, 35));
      const rows = await getPublicAvailability(now.dateStr, end);
      setOccupancy(rows);
    } finally {
      setLoadingAvail(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    void Promise.resolve().then(() => {
      setLoadingAvail(true);
      return refreshAvailability();
    });

    const unsub = subscribeToReservationChanges({
      onAnyChange: () => {
        void refreshAvailability();
      },
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = '';
      unsub();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, refreshAvailability, closeModal]);

  // Adım değişince içeriği yukarı kaydır
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  const daySlots = useMemo(
    () => computeSlotAvailability(selectedDate, guestCount, occupancy, settings),
    [selectedDate, guestCount, occupancy, settings]
  );

  const morningSlots = useMemo(
    () => daySlots.filter((s) => timeToMinutes(s.time) < 17 * 60),
    [daySlots]
  );

  const eveningSlots = useMemo(
    () => daySlots.filter((s) => timeToMinutes(s.time) >= 17 * 60),
    [daySlots]
  );

  const calendarCells = useMemo(
    () => getMonthCalendarCells(calMonth.year, calMonth.month),
    [calMonth.year, calMonth.month]
  );

  const selectedDayAvailability = useMemo(
    () => computeDayAvailability(selectedDate, guestCount, occupancy, settings),
    [selectedDate, guestCount, occupancy, settings]
  );

  const isSelectedTimeStillAvailable = useMemo(() => {
    if (!selectedTime) return false;
    const match = daySlots.find((s) => s.time === selectedTime);
    return Boolean(match && (match.state === 'available' || match.state === 'limited'));
  }, [daySlots, selectedTime]);

  const effectiveAlternatives = useMemo(() => {
    if (alternatives.length > 0) return alternatives;
    if (selectedTime && !isSelectedTimeStillAvailable) {
      return findAlternativeSlots(selectedTime, daySlots, 3);
    }
    return [];
  }, [alternatives, selectedTime, isSelectedTimeStillAvailable, daySlots]);

  function toggleTag(label: string) {
    setTags((prev) => {
      const exists = prev.includes(label);
      const next = exists ? prev.filter((t) => t !== label) : [...prev, label];
      if (!exists && label.includes('Doğum günü') && !note.toLowerCase().includes('sürpriz')) {
        setNote((n) => (n ? `${n} • Doğum günü özel sürprizi` : 'Doğum günü özel sürprizi'));
      }
      return next;
    });
  }

  function validateDetails(): boolean {
    if (fullName.trim().length < 2 || fullName.trim().length > 100) {
      setFormError('Lütfen adınızı ve soyadınızı girin (2–100 karakter).');
      return false;
    }
    if (!isValidTurkishPhone(phone)) {
      setFormError('Lütfen geçerli bir cep telefonu numarası girin (0 5XX XXX XX XX).');
      return false;
    }
    if (email.trim() && (email.trim().length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
      setFormError('Lütfen geçerli bir e-posta adresi girin veya alanı boş bırakın.');
      return false;
    }
    if (note.length > 500) {
      setFormError('Özel not en fazla 500 karakter olabilir.');
      return false;
    }
    if (!kvkkAccepted) {
      setFormError('Devam etmek için KVKK Aydınlatma Metni ve rezervasyon bilgilendirmesini onaylamanız gerekir.');
      return false;
    }
    setFormError('');
    return true;
  }

  async function handleConfirmReservation() {
    if (submitting) return;
    setFormError('');
    setAlternatives([]);
    setSubmitting(true);

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `rz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    }

    try {
      const result = await createReservation({
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        guest_count: guestCount,
        reservation_date: selectedDate,
        reservation_time: selectedTime,
        note: note.trim(),
        tags,
        source: 'web',
        idempotency_key: idempotencyKeyRef.current,
        honeypot,
      });

      if (!result.ok || !result.reservation) {
        if (result.code === 'CAPACITY_FULL') {
          await refreshAvailability();
          setAlternatives(findAlternativeSlots(selectedTime, daySlots, 3));
          setStep(3);
        }
        setFormError(result.message || 'Rezervasyon kaydedilemedi. Lütfen tekrar deneyin.');
        idempotencyKeyRef.current = '';
        return;
      }

      const saved = result.reservation;
      setConfirmedReservation(saved);
      setSameDayWarning(Boolean(result.same_day_warning));
      setStep('success');
      idempotencyKeyRef.current = '';

      const waUrl = buildCustomerWhatsAppUrl(saved, settings.whatsapp_number);
      const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
      try {
        const opened = window.open(waUrl, '_blank', 'noopener,noreferrer');
        if (!opened) {
          setWaPopupBlocked(true);
          if (isMobile) {
            window.location.href = waUrl;
          }
        } else {
          setWaPopupBlocked(false);
        }
      } catch {
        setWaPopupBlocked(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWaitlistSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateDetails() || submitting) return;
    setSubmitting(true);
    try {
      const res = await joinWaitlist({
        full_name: fullName.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        guest_count: guestCount,
        preferred_date: selectedDate,
        preferred_time: selectedTime || undefined,
        note: note.trim(),
      });
      if (!res.ok) {
        setFormError(res.message || 'Bekleme listesine katılırken hata oluştu.');
        return;
      }
      setWaitlistSuccess(true);
    } finally {
      setSubmitting(false);
    }
  }

  function resetForNewReservation() {
    setConfirmedReservation(null);
    setWaitlistSuccess(false);
    setFormError('');
    setAlternatives([]);
    setSelectedTime('');
    setStep(1);
  }

  if (!isOpen) return null;

  const todayStr = istNow.dateStr;
  const tomorrowStr = addDaysToDateStr(todayStr, 1);

  const renderSlotGroup = (title: string, slots: SlotAvailability[]) => {
    if (slots.length === 0) return null;
    return (
      <div className="mb-4 last:mb-0">
        <div className="font-accent text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">
          {title}
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {slots.map((slot) => {
            const disabled =
              slot.state === 'full' || slot.state === 'past' || slot.state === 'blocked';
            const isSelected = selectedTime === slot.time;

            return (
              <button
                key={slot.time}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setSelectedTime(slot.time);
                  setAlternatives([]);
                  setFormError('');
                }}
                className={`rz-chip ${isSelected ? 'rz-selected' : ''} ${
                  slot.recommended && !disabled ? 'rz-recommended' : ''
                } ${slot.state === 'limited' ? 'rz-limited' : ''}`}
              >
                <span className="font-display text-lg leading-none tracking-wide">{slot.time}</span>
                <span
                  className={`font-accent text-[10px] mt-1 font-semibold ${
                    isSelected
                      ? 'text-white/85'
                      : slot.state === 'limited'
                        ? 'text-amber-700'
                        : slot.state === 'full'
                          ? 'text-red-400'
                          : slot.recommended && !disabled
                            ? 'text-[#002664]'
                            : 'text-gray-400'
                  }`}
                >
                  {slot.state === 'past'
                    ? 'Geçti'
                    : slot.state === 'blocked'
                      ? 'Kapalı'
                      : slot.state === 'full'
                        ? 'Dolu'
                        : slot.state === 'limited'
                          ? `Son ${slot.remaining} yer`
                          : slot.recommended
                            ? 'Önerilen'
                            : 'Müsait'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className="rz-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rz-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 36 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="rz-modal"
      >
        {/* Header */}
        <div className="rz-header">
          <div className="rz-sheet-handle" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-accent text-[10px] font-bold uppercase tracking-[0.2em] text-white/60 block">
                TAAM CLUB • MASA REZERVASYONU
              </span>
              <h2 id="rz-modal-title" className="font-display text-2xl sm:text-3xl leading-tight mt-0.5">
                {step === 'success'
                  ? 'Rezervasyonunuz Alındı'
                  : step === 'waitlist'
                    ? 'Bekleme Listesi'
                    : step === 1
                      ? 'Kaç Kişisiniz?'
                      : step === 2
                        ? 'Tarih Seçin'
                        : step === 3
                          ? 'Saat Seçin'
                          : step === 4
                            ? 'Bilgileriniz'
                            : 'Özet ve Onay'}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
              aria-label="Kapat"
            >
              <X size={19} />
            </button>
          </div>

          {typeof step === 'number' && (
            <>
              <div className="rz-summary-strip">
                <span className="rz-summary-pill">
                  <Users size={12} /> {isLargeGroup ? `${settings.max_guests_per_reservation}+ Kişi` : `${guestCount} Kişi`}
                </span>
                {step >= 2 && (
                  <span className="rz-summary-pill">
                    <Calendar size={12} /> {formatShortTurkishDate(selectedDate)}
                  </span>
                )}
                {selectedTime && (
                  <span className="rz-summary-pill">
                    <Clock size={12} /> {selectedTime}
                  </span>
                )}
              </div>

              <div className="rz-stepper" aria-label={`Adım ${step} / 5`}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <div
                    key={s}
                    className={`rz-step-bar ${
                      s < step ? 'rz-done' : s === step ? 'rz-current' : ''
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Body */}
        <div ref={bodyRef} className="rz-body">
          {formError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-accent text-xs leading-relaxed"
            >
              <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* ─── ADIM 1: KİŞİ SAYISI ─── */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {/* Premium Büyük +/- Sayaç */}
                <div className="rz-counter-box">
                  <button
                    type="button"
                    disabled={guestCount <= 1}
                    onClick={() => {
                      setIsLargeGroup(false);
                      setGuestCount((c) => Math.max(1, c - 1));
                    }}
                    className="rz-counter-btn"
                    aria-label="Kişi sayısını azalt"
                  >
                    <Minus size={22} />
                  </button>

                  <div className="text-center">
                    <div className="font-display text-5xl text-[#002664] leading-none">
                      {isLargeGroup ? `${settings.max_guests_per_reservation}+` : guestCount}
                    </div>
                    <div className="font-accent text-xs font-semibold text-gray-500 mt-1">
                      {isLargeGroup ? 'Grup Rezervasyonu' : 'Misafir'}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!isLargeGroup && guestCount >= settings.max_guests_per_reservation}
                    onClick={() => {
                      setIsLargeGroup(false);
                      setGuestCount((c) => Math.min(settings.max_guests_per_reservation, c + 1));
                    }}
                    className="rz-counter-btn"
                    aria-label="Kişi sayısını artır"
                  >
                    <Plus size={22} />
                  </button>
                </div>

                {/* Hızlı Seçim Pill'leri */}
                <div>
                  <span className="block font-accent text-[11px] font-bold uppercase tracking-widest text-gray-400 mb-2">
                    Hızlı Seçim
                  </span>
                  <div className="grid grid-cols-4 gap-2">
                    {[2, 4, 6, 8].filter((n) => n <= settings.max_guests_per_reservation).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => {
                          setIsLargeGroup(false);
                          setGuestCount(num);
                          setFormError('');
                        }}
                        className={`rz-quick-pill ${!isLargeGroup && guestCount === num ? 'rz-selected' : ''}`}
                      >
                        {num} Kişi
                      </button>
                    ))}
                  </div>
                </div>

                {/* 10+ Grup Kartı */}
                <button
                  type="button"
                  onClick={() => setIsLargeGroup((prev) => !prev)}
                  className={`w-full min-h-[48px] px-4 py-3 rounded-xl border-2 font-accent text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    isLargeGroup
                      ? 'border-[#002664] bg-[#002664] text-white'
                      : 'border-dashed border-gray-300 text-[#002664] hover:border-[#002664]'
                  }`}
                >
                  <span>{settings.max_guests_per_reservation}+ Kişilik Grup / Özel Davet</span>
                  <ChevronRight size={16} />
                </button>

                {isLargeGroup && (
                  <div className="p-4 rounded-xl bg-[#F5F4F0] border border-[#E5E3DC] font-accent text-xs space-y-3">
                    <p className="text-gray-700 leading-relaxed">
                      <strong>{settings.max_guests_per_reservation} kişi üzeri</strong> gruplar için özel masa düzeni hazırlıyoruz. Doğrudan WhatsApp üzerinden ekibimize ulaşabilirsiniz.
                    </p>
                    <a
                      href={buildLargeGroupWhatsAppUrl(settings.whatsapp_number)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[46px] rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-white font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle size={16} />
                      WhatsApp ile Grup Rezervasyonu
                    </a>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-accent text-gray-500">
                  <span>Rezervasyonunuz var mı?</span>
                  <Link
                    to="/rezervasyon-sorgula"
                    onClick={closeModal}
                    className="text-[#002664] font-bold hover:text-[#E8291C]"
                  >
                    Kod ile Sorgula →
                  </Link>
                </div>
              </motion.div>
            )}

            {/* ─── ADIM 2: TARİH SEÇİMİ ─── */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
              >
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(todayStr);
                      setSelectedTime('');
                    }}
                    className={`rz-quick-pill px-3 text-xs ${selectedDate === todayStr ? 'rz-selected' : ''}`}
                  >
                    Bugün • {formatShortTurkishDate(todayStr)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate(tomorrowStr);
                      setSelectedTime('');
                    }}
                    className={`rz-quick-pill px-3 text-xs ${selectedDate === tomorrowStr ? 'rz-selected' : ''}`}
                  >
                    Yarın • {formatShortTurkishDate(tomorrowStr)}
                  </button>
                </div>

                {/* Ay Başlığı */}
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth((prev) =>
                        prev.month === 1
                          ? { year: prev.year - 1, month: 12 }
                          : { year: prev.year, month: prev.month - 1 }
                      )
                    }
                    className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                    aria-label="Önceki ay"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span className="font-accent font-bold text-sm text-[#111] capitalize">
                    {formatMonthTitle(calMonth.year, calMonth.month)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCalMonth((prev) =>
                        prev.month === 12
                          ? { year: prev.year + 1, month: 1 }
                          : { year: prev.year, month: prev.month + 1 }
                      )
                    }
                    className="w-10 h-10 rounded-xl border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                    aria-label="Sonraki ay"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>

                <div className="rz-calendar-grid mb-1">
                  {WEEKDAY_HEADERS.map((w) => (
                    <div key={w} className="text-center font-accent text-[11px] font-bold text-gray-400 py-1">
                      {w}
                    </div>
                  ))}
                </div>

                <div className="rz-calendar-grid">
                  {calendarCells.map((dateStr, idx) => {
                    if (!dateStr) return <div key={`empty-${idx}`} />;
                    const dayAvail = computeDayAvailability(dateStr, guestCount, occupancy, settings);
                    const dayNum = Number(dateStr.split('-')[2]);
                    const isDisabled = dayAvail.state === 'past' || dayAvail.state === 'closed';
                    const isSelected = selectedDate === dateStr;

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          setSelectedDate(dateStr);
                          setSelectedTime('');
                          setFormError('');
                        }}
                        className={`rz-calendar-day ${isSelected ? 'rz-selected' : ''} ${
                          dayAvail.state === 'limited' ? 'rz-limited' : ''
                        } ${dayAvail.state === 'full' ? 'rz-full' : ''}`}
                        aria-label={`${formatTurkishDate(dateStr)} - ${dayAvail.state}`}
                      >
                        <span>{dayNum}</span>
                        {dayAvail.state === 'limited' && !isSelected && (
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-0.5" />
                        )}
                        {dayAvail.state === 'full' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-4 mt-4 pt-3 border-t border-gray-100 text-[11px] font-accent text-gray-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#002664]" /> Seçili
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Az yer
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400" /> Dolu
                  </span>
                </div>

                {selectedDayAvailability.state === 'full' && (
                  <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="font-accent text-xs text-amber-900">
                      <strong>{formatShortTurkishDate(selectedDate)}</strong> tarihinde {guestCount} kişi için tüm saatler dolu.
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep('waitlist')}
                      className="min-h-[40px] px-4 rounded-xl bg-[#002664] text-white font-accent text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      Bekleme Listesine Katıl
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* ─── ADIM 3: SAAT SEÇİMİ ─── */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="font-accent text-xs font-semibold text-gray-600">
                    {formatTurkishDate(selectedDate)}
                  </div>
                  {loadingAvail && <Loader2 size={15} className="animate-spin text-[#002664]" />}
                </div>

                {effectiveAlternatives.length > 0 && (
                  <div className="mb-4 p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="font-accent text-xs font-bold text-[#002664] mb-2">
                      En yakın müsait alternatif saatler:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {effectiveAlternatives.map((alt) => (
                        <button
                          key={alt.time}
                          type="button"
                          onClick={() => {
                            setSelectedTime(alt.time);
                            setAlternatives([]);
                            setFormError('');
                          }}
                          className="min-h-[38px] px-3.5 rounded-lg bg-[#002664] text-white font-accent text-xs font-bold cursor-pointer"
                        >
                          {alt.time} ({alt.remaining} yer)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {renderSlotGroup('Gündüz & Öğle', morningSlots)}
                {renderSlotGroup('Akşam', eveningSlots)}

                {daySlots.every((s) => s.state !== 'available' && s.state !== 'limited') && (
                  <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-center">
                    <p className="font-accent text-xs text-amber-900 mb-3">
                      Bu gün için müsait saat kalmadı. Yer açıldığında öncelikli haber almak için bekleme listesine katılabilirsiniz.
                    </p>
                    <button
                      type="button"
                      onClick={() => setStep('waitlist')}
                      className="min-h-[44px] px-5 rounded-xl bg-[#002664] text-white font-accent text-xs font-bold cursor-pointer"
                    >
                      Bekleme Listesine Katıl
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* ─── ADIM 4: BİLGİLER ─── */}
            {step === 4 && (
              <motion.div
                key="step-4"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <input
                  type="text"
                  name="company_website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <label htmlFor="rz-fullname" className="block font-accent text-xs font-bold text-[#111] mb-1.5">
                    Ad Soyad *
                  </label>
                  <input
                    id="rz-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Örn: Ahmet Yılmaz"
                    autoComplete="name"
                    className="rz-input font-accent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="rz-phone" className="block font-accent text-xs font-bold text-[#111] mb-1.5">
                    Cep Telefonu (WhatsApp) *
                  </label>
                  <input
                    id="rz-phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(formatTurkishPhoneInput(e.target.value))}
                    placeholder="0 (5XX) XXX XX XX"
                    autoComplete="tel"
                    className="rz-input font-accent"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="rz-email" className="block font-accent text-xs font-bold text-[#111] mb-1.5">
                    E-posta <span className="font-normal text-gray-400">(İsteğe bağlı)</span>
                  </label>
                  <input
                    id="rz-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ornek@eposta.com"
                    autoComplete="email"
                    className="rz-input font-accent"
                  />
                </div>

                <div>
                  <span className="block font-accent text-xs font-bold text-[#111] mb-2">
                    Özel İstekler
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_NOTE_TAGS.map((tag) => {
                      const fullLabel = `${tag.emoji} ${tag.label}`;
                      const selected = tags.includes(fullLabel);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTag(fullLabel)}
                          className={`rz-tag-pill ${selected ? 'rz-selected' : ''}`}
                          aria-pressed={selected}
                        >
                          <span>{tag.emoji}</span>
                          <span>{tag.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="rz-note" className="block font-accent text-xs font-bold text-[#111] mb-1.5">
                    Özel Not <span className="font-normal text-gray-400">(İsteğe bağlı, maks. 500 karakter)</span>
                  </label>
                  <textarea
                    id="rz-note"
                    rows={2}
                    maxLength={500}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Doğum günü, alerji, bebek sandalyesi vb."
                    className="rz-input font-accent resize-none"
                  />
                </div>

                {/* KVKK & WhatsApp Aktarım Bilgilendirme Onayı */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F6F2] border border-[#E6E3DA] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={kvkkAccepted}
                    onChange={(e) => {
                      setKvkkAccepted(e.target.checked);
                      if (e.target.checked) setFormError('');
                    }}
                    className="mt-0.5 w-4 h-4 accent-[#002664] flex-shrink-0"
                    required
                  />
                  <span className="font-accent text-[11px] text-gray-700 leading-relaxed">
                    <strong>KVKK Aydınlatma Metni:</strong> Ad, telefon ve rezervasyon bilgilerimin yalnızca masa rezervasyonu ve onay iletişimi amacıyla işlenmesini; onay aşamasında kendi tercihimle WhatsApp üzerinden iletilmesini okudum ve onaylıyorum. *
                  </span>
                </label>
              </motion.div>
            )}

            {/* ─── ADIM 5: ÖZET VE ONAY ─── */}
            {step === 5 && (
              <motion.div
                key="step-5"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                <div className="rounded-2xl bg-[#F7F6F2] border border-[#E8E5DC] p-4 sm:p-5 space-y-3 font-accent text-sm">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-200/80">
                    <span className="text-gray-500">Kişi Sayısı</span>
                    <strong className="text-[#111]">{guestCount} Kişi</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-200/80">
                    <span className="text-gray-500">Tarih</span>
                    <strong className="text-[#111] text-right">{formatTurkishDate(selectedDate)}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-200/80">
                    <span className="text-gray-500">Saat</span>
                    <strong className="text-[#002664] font-display text-lg">{selectedTime}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-200/80">
                    <span className="text-gray-500">Ad Soyad</span>
                    <strong className="text-[#111] text-right">{fullName}</strong>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-500">Telefon</span>
                    <strong className="text-[#111]">{phone}</strong>
                  </div>
                  {(tags.length > 0 || note.trim()) && (
                    <div className="pt-2.5 border-t border-gray-200/80">
                      <span className="text-gray-500 text-xs block mb-1.5">Not & Etiketler</span>
                      <div className="flex flex-wrap gap-1.5 mb-1">
                        {tags.map((tg) => (
                          <span key={tg} className="px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-xs font-semibold">
                            {tg}
                          </span>
                        ))}
                      </div>
                      {note.trim() && <p className="text-xs text-[#333]">{note}</p>}
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs font-accent text-emerald-900 leading-relaxed">
                  <MessageCircle size={16} className="flex-shrink-0 mt-0.5 text-emerald-600" />
                  <span>
                    Talebiniz anında sistemimize kaydedilir ve hızlı onay için WhatsApp mesajınız otomatik hazırlanır.
                  </span>
                </div>
              </motion.div>
            )}

            {/* ─── BAŞARI EKRANI ─── */}
            {step === 'success' && confirmedReservation && (
              <motion.div
                key="step-success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-1 space-y-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto"
                >
                  <Check size={34} strokeWidth={3} />
                </motion.div>

                <div>
                  <p className="font-accent text-[11px] font-bold uppercase tracking-widest text-gray-400">
                    Rezervasyon Kodu
                  </p>
                  <div className="font-display text-3xl text-[#002664] tracking-wider mt-0.5">
                    {confirmedReservation.reservation_code}
                  </div>
                </div>

                {sameDayWarning && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 font-accent text-xs text-amber-900">
                    Bilgi: Aynı gün farklı bir saatte aktif bir rezervasyonunuz daha bulunuyor.
                  </div>
                )}

                <div className="rounded-2xl bg-[#F7F6F2] p-4 text-left font-accent text-xs space-y-1.5">
                  <div>
                    <strong>Ad Soyad:</strong> {confirmedReservation.full_name}
                  </div>
                  <div>
                    <strong>Kişi:</strong> {confirmedReservation.guest_count} Kişi
                  </div>
                  <div>
                    <strong>Tarih & Saat:</strong> {formatTurkishDate(confirmedReservation.reservation_date)} •{' '}
                    {confirmedReservation.reservation_time}
                  </div>
                  <div>
                    <strong>Durum:</strong> <span className="text-amber-700 font-bold">Onay Bekliyor</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <a
                    href={buildCustomerWhatsAppUrl(confirmedReservation, settings.whatsapp_number)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[50px] px-5 rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-white font-accent font-bold text-sm inline-flex items-center justify-center gap-2 shadow-md transition-colors"
                  >
                    <MessageCircle size={18} />
                    WhatsApp&apos;ta Gönder
                    <ExternalLink size={14} />
                  </a>
                  {waPopupBlocked && (
                    <p className="font-accent text-[11px] text-gray-500">
                      Otomatik yönlendirme açılmadıysa yukarıdaki butona dokunun. Kaydınız sistemimize güvenle iletildi.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <a
                    href={buildGoogleCalendarUrl(confirmedReservation, settings.dining_duration_minutes)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3 rounded-xl border border-gray-200 hover:border-[#002664] font-accent text-xs font-semibold text-[#111] inline-flex items-center justify-center gap-1.5"
                  >
                    <CalendarPlus size={14} className="text-[#002664]" />
                    Google Takvim
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadReservationIcs(confirmedReservation, settings.dining_duration_minutes)}
                    className="min-h-[42px] px-3 rounded-xl border border-gray-200 hover:border-[#002664] font-accent text-xs font-semibold text-[#111] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download size={14} className="text-[#002664]" />
                    Takvim (.ics)
                  </button>
                </div>

                <div className="pt-2 flex items-center justify-center gap-5 text-xs font-accent">
                  <button
                    type="button"
                    onClick={resetForNewReservation}
                    className="text-[#002664] font-bold hover:underline cursor-pointer"
                  >
                    Yeni Rezervasyon
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="text-gray-500 hover:text-gray-800 cursor-pointer"
                  >
                    Kapat
                  </button>
                </div>
              </motion.div>
            )}

            {/* ─── BEKLEME LİSTESİ ─── */}
            {step === 'waitlist' && (
              <motion.div key="step-waitlist" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                {waitlistSuccess ? (
                  <div className="text-center py-6 space-y-3">
                    <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                      <Sparkles size={26} />
                    </div>
                    <h3 className="font-display text-2xl text-[#002664]">Bekleme Listesine Eklendiniz</h3>
                    <p className="font-accent text-xs text-gray-600">
                      {formatTurkishDate(selectedDate)} tarihinde yer açıldığında WhatsApp üzerinden öncelikli bilgi vereceğiz.
                    </p>
                    <button
                      type="button"
                      onClick={closeModal}
                      className="min-h-[44px] px-6 rounded-xl bg-[#002664] text-white font-accent text-xs font-bold cursor-pointer"
                    >
                      Tamam
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleWaitlistSubmit} className="space-y-3.5">
                    <p className="font-accent text-xs text-gray-600">
                      <strong>{formatTurkishDate(selectedDate)}</strong> ({guestCount} kişi) için yer açıldığında ilk size haber verelim:
                    </p>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ad Soyad *"
                      className="rz-input font-accent"
                      required
                    />
                    <input
                      type="tel"
                      inputMode="tel"
                      value={phone}
                      onChange={(e) => setPhone(formatTurkishPhoneInput(e.target.value))}
                      placeholder="0 (5XX) XXX XX XX *"
                      className="rz-input font-accent"
                      required
                    />
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Tercih ettiğiniz saat aralığı"
                      className="rz-input font-accent"
                    />
                    <div className="flex gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="min-h-[46px] px-4 rounded-xl border border-gray-300 font-accent text-xs font-bold cursor-pointer"
                      >
                        Geri
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 min-h-[46px] rounded-xl bg-[#002664] text-white font-accent text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {submitting && <Loader2 size={14} className="animate-spin" />}
                        Bekleme Listesine Katıl
                      </button>
                    </div>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        {typeof step === 'number' && (
          <div className="rz-footer">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setStep((step - 1) as 1 | 2 | 3 | 4);
                }}
                className="min-h-[46px] px-4 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 font-accent text-xs font-bold text-[#111] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft size={16} />
                Geri
              </button>
            ) : (
              <div />
            )}

            {step < 5 ? (
              <button
                type="button"
                disabled={
                  (step === 1 && isLargeGroup) ||
                  (step === 2 &&
                    selectedDayAvailability.state !== 'available' &&
                    selectedDayAvailability.state !== 'limited') ||
                  (step === 3 && !isSelectedTimeStillAvailable)
                }
                onClick={() => {
                  if (step === 4 && !validateDetails()) return;
                  setFormError('');
                  setStep((step + 1) as 2 | 3 | 4 | 5);
                }}
                className="flex-1 sm:flex-none min-h-[46px] px-7 rounded-xl bg-[#002664] hover:bg-[#001a45] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-accent text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                Devam Et
                <ChevronRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmReservation}
                className="flex-1 sm:flex-none min-h-[48px] px-6 rounded-xl bg-[#E8291C] hover:bg-[#c01e12] disabled:opacity-60 text-white font-accent text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Kaydediliyor...
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    Rezervasyonu Onayla
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}

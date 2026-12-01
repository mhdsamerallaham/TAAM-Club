import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BellOff,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Eye,
  History,
  List,
  Lock,
  MessageCircle,
  Save,
  Search,
  Settings,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  getAdminReservations,
  getAdminWaitlist,
  getReservationSettings,
  markAllReservationsSeen,
  markReservationSeen,
  saveReservationSettings,
  subscribeToReservationChanges,
  updateReservationStatus,
  updateWaitlistStatus,
} from './api';
import { DEFAULT_RESERVATION_SETTINGS } from './config';
import type {
  BlockedSlot,
  Reservation,
  ReservationSettings,
  ReservationStatus,
  WaitlistEntry,
} from './types';
import {
  addDaysToDateStr,
  buildAdminToCustomerWhatsAppUrl,
  buildWaitlistNotifyWhatsAppUrl,
  computeSlotAvailability,
  formatShortTurkishDate,
  formatTurkishDate,
  getIstanbulNow,
  getStatusMeta,
  playReservationBell,
  startReservationBellLoop,
  stopReservationBell,
  unlockNotificationAudio,
} from './utils';
import './reservation.css';

type SubView = 'list' | 'timeline' | 'waitlist' | 'stats' | 'settings';
type DatePreset = 'today' | 'tomorrow' | 'week' | 'all' | 'range';

const WEEKDAY_NAMES = [
  { id: 1, label: 'Pzt' },
  { id: 2, label: 'Sal' },
  { id: 3, label: 'Çar' },
  { id: 4, label: 'Per' },
  { id: 5, label: 'Cum' },
  { id: 6, label: 'Cmt' },
  { id: 0, label: 'Paz' },
];

export default function AdminReservationsTab({
  onUnreadCountChange,
}: {
  onUnreadCountChange?: (count: number) => void;
}) {
  const istNow = useMemo(() => getIstanbulNow(), []);

  const [subView, setSubView] = useState<SubView>('list');
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);
  const [settings, setSettings] = useState<ReservationSettings>(DEFAULT_RESERVATION_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Bell & Notification state
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [isBellRinging, setIsBellRinging] = useState(false);

  // Filters
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [rangeStart, setRangeStart] = useState(istNow.dateStr);
  const [rangeEnd, setRangeEnd] = useState(addDaysToDateStr(istNow.dateStr, 7));
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | 'all'>('all');
  const [minGuestsFilter, setMinGuestsFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [timelineDate, setTimelineDate] = useState(istNow.dateStr);

  // Status Change Confirmation Modal
  const [pendingAction, setPendingAction] = useState<{
    reservation: Reservation;
    targetStatus: ReservationStatus;
    overrideWarning?: string;
  } | null>(null);
  const [actionAdminNote, setActionAdminNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // Settings form helpers
  const [savingSettings, setSavingSettings] = useState(false);
  const [newBlockDate, setNewBlockDate] = useState(istNow.dateStr);
  const [newBlockTime, setNewBlockTime] = useState('');
  const [newBlockReason, setNewBlockReason] = useState('');

  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 60000);
    return () => window.clearInterval(t);
  }, []);

  const showToast = useCallback((msg: string, type: 'success' | 'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [rzList, wlList, st] = await Promise.all([
        getAdminReservations(),
        getAdminWaitlist(),
        getReservationSettings(),
      ]);
      setReservations(rzList);
      setWaitlist(wlList);
      setSettings(st);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
    const unsub = subscribeToReservationChanges({
      onNewReservation: (newRz) => {
        if (soundEnabledRef.current) {
          setIsBellRinging(true);
          startReservationBellLoop(60_000, () => setIsBellRinging(false));
        }
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && newRz) {
          try {
            new Notification('Yeni TAAM Rezervasyonu 🔔', {
              body: `${newRz.full_name} • ${newRz.guest_count} Kişi • ${newRz.reservation_date} ${newRz.reservation_time}`,
            });
          } catch {
            // Ignore notification errors
          }
        }
      },
      onAnyChange: () => {
        loadAll();
      },
    });
    return () => {
      unsub();
      stopReservationBell();
    };
  }, [loadAll]);

  const unseenCount = useMemo(
    () => reservations.filter((r) => !r.is_seen && r.status === 'pending').length,
    [reservations]
  );

  // Update browser tab title & parent unread badge
  useEffect(() => {
    onUnreadCountChange?.(unseenCount);
    document.title = unseenCount > 0 ? `(${unseenCount}) TAAM Admin` : 'Admin Panel | TAAM Club';
    return () => {
      document.title = 'Admin Panel | TAAM Club';
    };
  }, [unseenCount, onUnreadCountChange]);

  // Tüm bekleyen yeni rezervasyonlar onaylandığında/okunduğunda zil sesini otomatik durdur
  useEffect(() => {
    if (unseenCount === 0 || !soundEnabled) {
      stopReservationBell();
      void Promise.resolve().then(() => setIsBellRinging(false));
    }
  }, [unseenCount, soundEnabled]);

  async function handleEnableSoundAndNotifications() {
    unlockNotificationAudio();
    setSoundEnabled(true);
    setIsBellRinging(true);
    playReservationBell(() => setIsBellRinging(false));
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => null);
    }
    showToast('Velvet zil sesi ve bildirimler etkinleştirildi.', 'success');
  }

  // Summary KPI counts
  const kpi = useMemo(() => {
    const todayStr = istNow.dateStr;
    const todayItems = reservations.filter(
      (r) => r.reservation_date === todayStr && r.status !== 'cancelled'
    );
    const pendingItems = reservations.filter((r) => r.status === 'pending');
    const cancelledItems = reservations.filter((r) => r.status === 'cancelled');
    const todayGuests = todayItems.reduce((sum, r) => sum + r.guest_count, 0);
    return {
      todayCount: todayItems.length,
      pendingCount: pendingItems.length,
      todayGuests,
      cancelledCount: cancelledItems.length,
    };
  }, [reservations, istNow.dateStr]);

  // Filtered reservations
  const filteredReservations = useMemo(() => {
    const todayStr = istNow.dateStr;
    const tomorrowStr = addDaysToDateStr(todayStr, 1);
    const weekEndStr = addDaysToDateStr(todayStr, 7);
    const q = searchQuery.trim().toLowerCase();

    return reservations.filter((r) => {
      if (datePreset === 'today' && r.reservation_date !== todayStr) return false;
      if (datePreset === 'tomorrow' && r.reservation_date !== tomorrowStr) return false;
      if (datePreset === 'week' && (r.reservation_date < todayStr || r.reservation_date > weekEndStr)) {
        return false;
      }
      if (datePreset === 'range' && (r.reservation_date < rangeStart || r.reservation_date > rangeEnd)) {
        return false;
      }
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (minGuestsFilter && r.guest_count < Number(minGuestsFilter)) return false;
      if (q) {
        const hay = `${r.full_name} ${r.phone} ${r.reservation_code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [reservations, datePreset, rangeStart, rangeEnd, statusFilter, minGuestsFilter, searchQuery, istNow.dateStr]);

  // Execute status transition
  async function confirmStatusChange(forceOverride = false) {
    if (!pendingAction || actionBusy) return;
    setActionBusy(true);
    try {
      const res = await updateReservationStatus(
        pendingAction.reservation.id,
        pendingAction.targetStatus,
        actionAdminNote,
        forceOverride
      );
      if (!res.ok) {
        if (res.code === 'OVERRIDE_REQUIRED') {
          setPendingAction({
            ...pendingAction,
            overrideWarning: res.message || 'Bu saat dolu. Yine de onaylamak istiyor musunuz?',
          });
          return;
        }
        showToast(res.message || 'Durum güncellenemedi.', 'error');
        return;
      }
      stopReservationBell();
      setIsBellRinging(false);
      showToast('Rezervasyon durumu güncellendi.', 'success');
      setPendingAction(null);
      setActionAdminNote('');
      await loadAll();
    } finally {
      setActionBusy(false);
    }
  }

  // Timeline slots for selected day
  const timelineSlots = useMemo(() => {
    const occupancy = reservations.map((r) => ({
      reservation_date: r.reservation_date,
      reservation_time: r.reservation_time,
      guest_count: r.guest_count,
      status: r.status,
    }));
    return computeSlotAvailability(timelineDate, 1, occupancy, settings);
  }, [reservations, timelineDate, settings]);

  // Waitlist entries enriched with "spot opened" flag
  const enrichedWaitlist = useMemo(() => {
    const occupancy = reservations.map((r) => ({
      reservation_date: r.reservation_date,
      reservation_time: r.reservation_time,
      guest_count: r.guest_count,
      status: r.status,
    }));
    return waitlist.map((w) => {
      const slots = computeSlotAvailability(w.preferred_date, w.guest_count, occupancy, settings);
      const hasOpenSpot = w.preferred_time
        ? slots.some(
            (s) => s.time === w.preferred_time && (s.state === 'available' || s.state === 'limited')
          )
        : slots.some((s) => s.state === 'available' || s.state === 'limited');
      return { ...w, hasOpenSpot };
    });
  }, [waitlist, reservations, settings]);

  // Simple peak-hour & weekday statistics
  const stats = useMemo(() => {
    const active = reservations.filter((r) => r.status !== 'cancelled');
    const byHour = new Map<string, number>();
    const byDay = new Map<number, number>();
    active.forEach((r) => {
      const hr = `${r.reservation_time.slice(0, 2)}:00`;
      byHour.set(hr, (byHour.get(hr) || 0) + r.guest_count);
      const [y, m, d] = r.reservation_date.split('-').map(Number);
      const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      byDay.set(dow, (byDay.get(dow) || 0) + r.guest_count);
    });
    const hours = Array.from(byHour.entries()).sort((a, b) => a[0].localeCompare(b[0]));
    const maxHourVal = Math.max(1, ...hours.map((h) => h[1]));
    const days = WEEKDAY_NAMES.map((w) => ({ label: w.label, count: byDay.get(w.id) || 0 }));
    const maxDayVal = Math.max(1, ...days.map((d) => d.count));
    return { hours, maxHourVal, days, maxDayVal, totalActive: active.length };
  }, [reservations]);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const saved = await saveReservationSettings(settings);
      setSettings(saved);
      showToast('Rezervasyon ayarları kaydedildi.', 'success');
    } catch {
      showToast('Ayarlar kaydedilirken hata oluştu.', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  function addManualBlock() {
    if (!newBlockDate) return;
    const entry: BlockedSlot = {
      date: newBlockDate,
      time: newBlockTime || undefined,
      reason: newBlockReason.trim() || 'Özel etkinlik / Kapalı',
    };
    setSettings((s) => ({
      ...s,
      blocked_slots: [...(s.blocked_slots || []), entry],
    }));
    setNewBlockTime('');
    setNewBlockReason('');
  }

  function removeManualBlock(idx: number) {
    setSettings((s) => ({
      ...s,
      blocked_slots: s.blocked_slots.filter((_, i) => i !== idx),
    }));
  }

  function isPendingOverdue(r: Reservation): boolean {
    if (r.status !== 'pending') return false;
    const elapsedMin = (nowMs - new Date(r.created_at).getTime()) / 60000;
    return elapsedMin >= (settings.pending_alert_minutes || 30);
  }

  function hasBirthday(r: Reservation): boolean {
    return (
      (r.tags || []).some((t) => t.toLowerCase().includes('doğum') || t.includes('🎂')) ||
      (r.note || '').toLowerCase().includes('doğum')
    );
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg font-accent text-sm text-white ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.type === 'success' ? <Check size={15} /> : <AlertTriangle size={15} />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* ─── ÜST BİLDİRİM & ZİL SESİ ÇUBUĞU ─── */}
      <div className="bg-white rounded-2xl border border-taam-tile p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {!soundEnabled ? (
            <button
              type="button"
              onClick={handleEnableSoundAndNotifications}
              className="px-4 py-2 rounded-xl bg-[#E8291C] hover:bg-[#c01e12] text-white font-accent text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Bell size={15} className={unseenCount > 0 ? 'rz-bell-active' : ''} />
              Sesi Aç / Bildirimleri Etkinleştir
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSoundEnabled(false)}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-accent text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Volume2 size={15} className={unseenCount > 0 ? 'rz-bell-active text-emerald-600' : ''} />
              Zil Sesi Açık
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isBellRinging) {
                stopReservationBell();
                setIsBellRinging(false);
              } else {
                setIsBellRinging(true);
                playReservationBell(() => setIsBellRinging(false));
              }
            }}
            className="px-3 py-2 rounded-xl border border-gray-200 hover:border-[#0A1F5C] font-accent text-xs font-semibold text-[#111] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Bell size={14} className={isBellRinging ? 'rz-bell-active text-[#E8291C]' : ''} />
            {isBellRinging ? 'Sesi Durdur' : 'Sesi Test Et'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {unseenCount > 0 && (
            <button
              type="button"
              onClick={async () => {
                await markAllReservationsSeen();
                await loadAll();
              }}
              className="px-3.5 py-2 rounded-xl bg-[#0A1F5C] text-white font-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck size={14} />
              Tümünü Okundu Yap ({unseenCount})
            </button>
          )}
          {!soundEnabled && (
            <span className="inline-flex items-center gap-1 font-accent text-[11px] text-gray-400">
              <BellOff size={13} /> Ses kapalı
            </span>
          )}
        </div>
      </div>

      {/* ─── ÖZET KPI KARTLARI ─── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-taam-gray">Bugünkü Rezervasyon</div>
          <div className="font-display text-3xl text-[#0A1F5C] mt-1">{kpi.todayCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 p-4">
          <div className="font-accent text-xs text-amber-700">Onay Bekleyenler</div>
          <div className="font-display text-3xl text-amber-600 mt-1">{kpi.pendingCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-taam-gray">Bugün Toplam Kişi</div>
          <div className="font-display text-3xl text-emerald-700 mt-1">{kpi.todayGuests}</div>
        </div>
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-taam-gray">İptaller (Arşiv)</div>
          <div className="font-display text-3xl text-gray-500 mt-1">{kpi.cancelledCount}</div>
        </div>
      </div>

      {/* ─── ALT SEKMELER ─── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'list' as SubView, label: 'Rezervasyon Listesi', icon: <List size={15} /> },
          { id: 'timeline' as SubView, label: 'Günlük Çizelge', icon: <Calendar size={15} /> },
          {
            id: 'waitlist' as SubView,
            label: `Bekleme Listesi (${waitlist.filter((w) => w.status === 'waiting').length})`,
            icon: <Clock size={15} />,
          },
          { id: 'stats' as SubView, label: 'İstatistikler', icon: <BarChart3 size={15} /> },
          { id: 'settings' as SubView, label: 'Rezervasyon Ayarları', icon: <Settings size={15} /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSubView(item.id)}
            className={`px-3.5 py-2 rounded-xl font-accent text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
              subView === item.id
                ? 'bg-[#0A1F5C] text-white'
                : 'bg-white border border-taam-tile text-taam-charcoal hover:border-[#0A1F5C]'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {/* ─── 1. LİSTE GÖRÜNÜMÜ ─── */}
      {subView === 'list' && (
        <div className="space-y-4">
          {/* Filtreler */}
          <div className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'today', label: 'Bugün' },
                  { id: 'tomorrow', label: 'Yarın' },
                  { id: 'week', label: 'Bu Hafta' },
                  { id: 'range', label: 'Tarih Aralığı' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setDatePreset(p.id)}
                  className={`px-3 py-1.5 rounded-lg font-accent text-xs font-bold cursor-pointer ${
                    datePreset === p.id
                      ? 'bg-[#0A1F5C] text-white'
                      : 'bg-taam-off-white text-taam-charcoal hover:bg-gray-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}

              {datePreset === 'range' && (
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                    className="border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-accent"
                  />
                  <span className="text-xs text-gray-400">–</span>
                  <input
                    type="date"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                    className="border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-accent"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Ad, telefon veya kod ara..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 font-accent text-xs"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as ReservationStatus | 'all')}
                className="px-3 py-2 rounded-xl border border-gray-200 font-accent text-xs bg-white"
              >
                <option value="all">Tüm Durumlar</option>
                <option value="pending">Beklemede</option>
                <option value="confirmed">Onaylandı</option>
                <option value="completed">Tamamlandı</option>
                <option value="no_show">Gelmedi</option>
                <option value="cancelled">İptal</option>
              </select>

              <select
                value={minGuestsFilter}
                onChange={(e) => setMinGuestsFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-200 font-accent text-xs bg-white"
              >
                <option value="">Tüm Kişi Sayıları</option>
                <option value="2">2+ Kişi</option>
                <option value="4">4+ Kişi</option>
                <option value="6">6+ Kişi</option>
                <option value="8">8+ Kişi</option>
              </select>
            </div>
          </div>

          {/* Kart / Liste */}
          {loading ? (
            <div className="text-center py-12 font-accent text-sm text-taam-gray">Yükleniyor...</div>
          ) : filteredReservations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-taam-tile p-10 text-center font-accent text-sm text-taam-gray">
              Seçili kriterlere uygun rezervasyon bulunamadı.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReservations.map((r) => {
                const meta = getStatusMeta(r.status);
                const overdue = isPendingOverdue(r);
                const birthday = hasBirthday(r);

                return (
                  <div
                    key={r.id}
                    className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-xs ${
                      !r.is_seen && r.status === 'pending'
                        ? 'border-[#E8291C] ring-2 ring-[#E8291C]/15 bg-white'
                        : 'border-taam-tile'
                    } ${meta.rowClass}`}
                  >
                    {/* Üst Satır: Kod, Durum, Rozetler, Tarih/Saat */}
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-gray-100">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!r.is_seen && r.status === 'pending' && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E8291C] text-white font-accent text-[10px] font-bold uppercase tracking-wider">
                            YENİ
                          </span>
                        )}
                        <span className="font-display text-lg text-[#002664] tracking-wide leading-none">
                          {r.reservation_code}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full border font-accent text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {birthday && (
                          <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 font-accent text-[11px] font-bold">
                            🎂
                          </span>
                        )}
                        {overdue && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-accent text-[10px] font-bold">
                            ⏳ {settings.pending_alert_minutes}+ dk
                          </span>
                        )}
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="font-display text-lg text-[#111] leading-none">
                          {r.reservation_time}
                        </div>
                        <div className="font-accent text-[11px] text-gray-500 mt-0.5">
                          {formatShortTurkishDate(r.reservation_date)}
                        </div>
                      </div>
                    </div>

                    {/* Orta Satır: Müşteri & Kişi Bilgisi */}
                    <div className="py-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-accent font-bold text-sm text-[#111] truncate">
                          {r.full_name}
                        </div>
                        <a
                          href={`tel:${r.phone.replace(/\s+/g, '')}`}
                          className="font-accent text-xs text-[#002664] font-semibold hover:underline"
                        >
                          {r.phone}
                        </a>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F4F0] font-accent text-xs font-bold text-[#002664]">
                        <Users size={14} />
                        {r.guest_count} Kişi
                      </div>
                    </div>

                    {(r.tags?.length > 0 || r.note || r.admin_note) && (
                      <div className="mb-3 p-2.5 rounded-xl bg-[#F7F6F2] font-accent text-xs text-gray-700 space-y-1">
                        {r.tags?.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {r.tags.map((tg) => (
                              <span
                                key={tg}
                                className="px-2 py-0.5 rounded-full bg-white border border-gray-200 text-[11px] font-semibold"
                              >
                                {tg}
                              </span>
                            ))}
                          </div>
                        )}
                        {r.note && <p className="italic text-gray-600">“{r.note}”</p>}
                        {r.admin_note && (
                          <p className="text-[#002664] font-semibold">Admin Notu: {r.admin_note}</p>
                        )}
                      </div>
                    )}

                    {/* Alt Satır: Mobil Uyumlu Büyük Dokunma Hedefli Aksiyonlar (Silme YOK) */}
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-1">
                      {r.status !== 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionAdminNote('');
                            setPendingAction({ reservation: r, targetStatus: 'confirmed' });
                          }}
                          className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-accent text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check size={14} /> Onayla
                        </button>
                      )}

                      {r.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => {
                            setActionAdminNote('');
                            setPendingAction({ reservation: r, targetStatus: 'cancelled' });
                          }}
                          className="min-h-[40px] px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-accent text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <X size={14} /> İptal Et
                        </button>
                      )}

                      <a
                        href={buildAdminToCustomerWhatsAppUrl(
                          r,
                          r.status === 'cancelled' ? 'cancel' : 'confirm'
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#25D366] hover:bg-[#1fb857] text-white font-accent text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageCircle size={14} />
                        {r.status === 'cancelled' ? 'İptal WA' : 'WhatsApp'}
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistoryId((prev) => (prev === r.id ? null : r.id))
                        }
                        className="min-h-[40px] px-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 font-accent text-xs font-semibold text-gray-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <History size={14} />
                        {expandedHistoryId === r.id ? 'Gizle' : 'Detay'}
                      </button>
                    </div>

                    {/* Genişletilebilir İkincil İşlemler & Durum Geçmişi */}
                    {expandedHistoryId === r.id && (
                      <div className="mt-3 pt-3 border-t border-gray-200/80 space-y-3">
                        <div className="flex flex-wrap gap-2">
                          {!r.is_seen && (
                            <button
                              type="button"
                              onClick={async () => {
                                await markReservationSeen(r.id);
                                await loadAll();
                              }}
                              className="min-h-[36px] px-3 rounded-lg border border-gray-300 bg-white font-accent text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye size={13} /> Okundu İşaretle
                            </button>
                          )}
                          {r.status === 'confirmed' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionAdminNote('');
                                  setPendingAction({ reservation: r, targetStatus: 'completed' });
                                }}
                                className="min-h-[36px] px-3 rounded-lg bg-blue-600 text-white font-accent text-xs font-bold cursor-pointer"
                              >
                                Tamamlandı
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActionAdminNote('');
                                  setPendingAction({ reservation: r, targetStatus: 'no_show' });
                                }}
                                className="min-h-[36px] px-3 rounded-lg bg-purple-600 text-white font-accent text-xs font-bold cursor-pointer"
                              >
                                Gelmedi
                              </button>
                              <a
                                href={buildAdminToCustomerWhatsAppUrl(r, 'reminder')}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[36px] px-3 rounded-lg border border-emerald-600 text-emerald-700 font-accent text-xs font-bold inline-flex items-center gap-1"
                              >
                                <Clock size={13} /> Hatırlatma WA
                              </a>
                            </>
                          )}
                        </div>

                        <div className="font-accent text-xs text-gray-600 space-y-1">
                          <div className="font-bold text-[#111]">Durum Geçmişi:</div>
                          {(r.status_history || []).length === 0 ? (
                            <div>Kayıt oluşturuldu: {new Date(r.created_at).toLocaleString('tr-TR')}</div>
                          ) : (
                            r.status_history?.map((h, idx) => (
                              <div key={idx} className="flex flex-wrap items-center gap-1.5">
                                <span className="text-gray-400">
                                  {new Date(h.at).toLocaleString('tr-TR')}
                                </span>
                                <span>→</span>
                                <span className="font-bold">{getStatusMeta(h.status).label}</span>
                                {h.override && (
                                  <span className="text-amber-700 font-semibold">(Kapasite Aşımı)</span>
                                )}
                                {h.note && <span className="italic">— {h.note}</span>}
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── 2. GÜNLÜK ZAMAN ÇİZELGESİ ─── */}
      {subView === 'timeline' && (
        <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xl text-[#0A1F5C]">Günlük Kapasite & Zaman Çizelgesi</h3>
              <p className="font-accent text-xs text-gray-500">
                {formatTurkishDate(timelineDate)} • Saatlik kapasite: {settings.hourly_capacity} kişi
              </p>
            </div>
            <input
              type="date"
              value={timelineDate}
              onChange={(e) => setTimelineDate(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 font-accent text-xs"
            />
          </div>

          <div className="space-y-2">
            {timelineSlots.map((slot) => {
              const pct = Math.min(100, Math.round((slot.occupied / Math.max(1, slot.capacity)) * 100));
              const slotBookings = reservations.filter(
                (r) =>
                  r.reservation_date === timelineDate &&
                  r.reservation_time === slot.time &&
                  r.status !== 'cancelled'
              );
              return (
                <div
                  key={slot.time}
                  className="p-3 rounded-xl border border-gray-100 bg-taam-off-white/60 flex flex-col sm:flex-row sm:items-center gap-3"
                >
                  <div className="w-20 font-display text-lg text-[#0A1F5C]">{slot.time}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between font-accent text-xs mb-1">
                      <span>
                        Dolu: <strong>{slot.occupied}</strong> / {slot.capacity} kişi
                      </span>
                      <span className="text-gray-500">
                        {slot.state === 'blocked' ? '🔒 Kapalı' : `Kalan: ${slot.remaining}`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90 ? 'bg-red-500' : pct >= 65 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {slotBookings.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {slotBookings.map((b) => (
                          <span
                            key={b.id}
                            className={`px-2 py-0.5 rounded-md border font-accent text-[11px] ${
                              getStatusMeta(b.status).badgeClass
                            }`}
                          >
                            {b.full_name} ({b.guest_count}k)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── 3. BEKLEME LİSTESİ ─── */}
      {subView === 'waitlist' && (
        <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3">
          <h3 className="font-display text-xl text-[#0A1F5C]">Bekleme Listesi</h3>
          {enrichedWaitlist.length === 0 ? (
            <p className="font-accent text-sm text-gray-500 py-6 text-center">
              Henüz bekleme listesinde kayıt yok.
            </p>
          ) : (
            enrichedWaitlist.map((w) => (
              <div
                key={w.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  w.hasOpenSpot && w.status === 'waiting'
                    ? 'border-emerald-400 bg-emerald-50/60'
                    : 'border-gray-200'
                }`}
              >
                <div className="font-accent text-xs space-y-1">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm text-[#111]">{w.full_name}</strong>
                    <span className="text-gray-600">{w.phone}</span>
                    {w.hasOpenSpot && w.status === 'waiting' && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px]">
                        🎉 YER AÇILDI!
                      </span>
                    )}
                  </div>
                  <div className="text-gray-600">
                    {formatShortTurkishDate(w.preferred_date)}
                    {w.preferred_time ? ` • ${w.preferred_time}` : ''} • {w.guest_count} Kişi
                    {w.note ? ` • Not: ${w.note}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={buildWaitlistNotifyWhatsAppUrl(
                      w.full_name,
                      w.phone,
                      w.preferred_date,
                      w.preferred_time
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={async () => {
                      await updateWaitlistStatus(w.id, 'notified');
                      await loadAll();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#25D366] text-white font-accent text-xs font-bold inline-flex items-center gap-1"
                  >
                    <MessageCircle size={13} /> WhatsApp&apos;tan Haber Ver
                  </a>
                  {w.status === 'waiting' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateWaitlistStatus(w.id, 'dismissed');
                        await loadAll();
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-300 font-accent text-xs cursor-pointer"
                    >
                      Kapat
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── 4. İSTATİSTİKLER ─── */}
      {subView === 'stats' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3">
            <h3 className="font-display text-xl text-[#0A1F5C]">En Yoğun Günler (Toplam Kişi)</h3>
            {stats.days.map((d) => (
              <div key={d.label} className="flex items-center gap-3 font-accent text-xs">
                <span className="w-8 font-bold">{d.label}</span>
                <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0A1F5C] rounded-full"
                    style={{ width: `${Math.round((d.count / stats.maxDayVal) * 100)}%` }}
                  />
                </div>
                <span className="w-10 text-right font-bold">{d.count}</span>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3">
            <h3 className="font-display text-xl text-[#0A1F5C]">En Yoğun Saatler (Toplam Kişi)</h3>
            {stats.hours.length === 0 ? (
              <p className="font-accent text-xs text-gray-500">Henüz yeterli veri yok.</p>
            ) : (
              stats.hours.map(([hr, cnt]) => (
                <div key={hr} className="flex items-center gap-3 font-accent text-xs">
                  <span className="w-12 font-bold">{hr}</span>
                  <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#E8291C] rounded-full"
                      style={{ width: `${Math.round((cnt / stats.maxHourVal) * 100)}%` }}
                    />
                  </div>
                  <span className="w-10 text-right font-bold">{cnt}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─── 5. REZERVASYON AYARLARI ─── */}
      {subView === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-taam-tile p-5 space-y-5 max-w-2xl">
          <h3 className="font-display text-2xl text-[#0A1F5C]">Kapasite & Çalışma Saatleri Ayarları</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-accent text-xs">
            <div>
              <label className="block font-bold mb-1">Restoran WhatsApp Numarası</label>
              <input
                type="text"
                value={settings.whatsapp_number}
                onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                placeholder="905XXXXXXXXX"
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Saat Başına Maks. Kapasite (Kişi)</label>
              <input
                type="number"
                min={1}
                max={500}
                value={settings.hourly_capacity}
                onChange={(e) => setSettings({ ...settings, hourly_capacity: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Tek Rezervasyon Maks. Kişi</label>
              <input
                type="number"
                min={1}
                max={50}
                value={settings.max_guests_per_reservation}
                onChange={(e) =>
                  setSettings({ ...settings, max_guests_per_reservation: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Saat Aralığı (Dakika)</label>
              <select
                value={settings.slot_interval_minutes}
                onChange={(e) =>
                  setSettings({ ...settings, slot_interval_minutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-gray-300 bg-white"
              >
                <option value={15}>15 dk</option>
                <option value={30}>30 dk</option>
                <option value={60}>60 dk</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Masada Kalma Süresi (Dakika)</label>
              <input
                type="number"
                min={30}
                max={240}
                step={15}
                value={settings.dining_duration_minutes}
                onChange={(e) =>
                  setSettings({ ...settings, dining_duration_minutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">En Az Önceden Rezervasyon (Dakika)</label>
              <input
                type="number"
                min={0}
                max={1440}
                step={15}
                value={settings.min_lead_minutes}
                onChange={(e) => setSettings({ ...settings, min_lead_minutes: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Açılış Saati</label>
              <input
                type="time"
                value={settings.open_time}
                onChange={(e) => setSettings({ ...settings, open_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Kapanış Saati</label>
              <input
                type="time"
                value={settings.close_time}
                onChange={(e) => setSettings({ ...settings, close_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">En Fazla Kaç Gün İleriye</label>
              <input
                type="number"
                min={1}
                max={180}
                value={settings.max_advance_days}
                onChange={(e) => setSettings({ ...settings, max_advance_days: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Onaysız Bekleme Uyarısı (Dakika)</label>
              <input
                type="number"
                min={5}
                max={1440}
                value={settings.pending_alert_minutes}
                onChange={(e) =>
                  setSettings({ ...settings, pending_alert_minutes: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-gray-300"
              />
            </div>
          </div>

          {/* Kapalı Hafta Günleri */}
          <div className="font-accent text-xs">
            <span className="block font-bold mb-2">Haftalık Kapalı Günler</span>
            <div className="flex flex-wrap gap-2">
              {WEEKDAY_NAMES.map((w) => {
                const isClosed = settings.closed_weekdays.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        closed_weekdays: isClosed
                          ? s.closed_weekdays.filter((d) => d !== w.id)
                          : [...s.closed_weekdays, w.id],
                      }))
                    }
                    className={`px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                      isClosed
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-white text-gray-700 border-gray-200'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Manuel Gün / Saat Kapatma (Özel Etkinlik) */}
          <div className="pt-4 border-t border-gray-100 space-y-3 font-accent text-xs">
            <div className="flex items-center gap-2 font-bold text-[#0A1F5C]">
              <Lock size={14} /> Özel Etkinlik / Manuel Gün veya Saat Kapatma
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="date"
                value={newBlockDate}
                onChange={(e) => setNewBlockDate(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-gray-300"
              />
              <input
                type="time"
                value={newBlockTime}
                onChange={(e) => setNewBlockTime(e.target.value)}
                placeholder="Boş = Tüm Gün"
                className="px-2.5 py-2 rounded-lg border border-gray-300"
              />
              <input
                type="text"
                value={newBlockReason}
                onChange={(e) => setNewBlockReason(e.target.value)}
                placeholder="Sebep (örn: Özel etkinlik)"
                className="px-2.5 py-2 rounded-lg border border-gray-300"
              />
              <button
                type="button"
                onClick={addManualBlock}
                className="px-3 py-2 rounded-lg bg-[#0A1F5C] text-white font-bold cursor-pointer"
              >
                Kapatma Ekle
              </button>
            </div>

            {settings.blocked_slots.length > 0 && (
              <div className="space-y-1.5">
                {settings.blocked_slots.map((b, idx) => (
                  <div
                    key={`${b.date}-${b.time || 'all'}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-red-50 border border-red-100"
                  >
                    <span>
                      <strong>{b.date}</strong> {b.time ? `• ${b.time}` : '• Tüm Gün'}{' '}
                      {b.reason ? `(${b.reason})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeManualBlock(idx)}
                      className="text-red-600 hover:text-red-800 cursor-pointer"
                      aria-label="Kapatmayı kaldır"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="btn-taam btn-taam-primary text-sm px-6 py-3 inline-flex items-center gap-2"
          >
            <Save size={15} />
            {savingSettings ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
          </button>
        </form>
      )}

      {/* ─── DURUM DEĞİŞİKLİĞİ ONAY MODALI ─── */}
      {pendingAction && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl text-[#0A1F5C]">Durum Güncelleme Onayı</h3>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="font-accent text-xs text-gray-600 leading-relaxed">
              <strong>{pendingAction.reservation.reservation_code}</strong> ({pendingAction.reservation.full_name} •{' '}
              {pendingAction.reservation.guest_count} kişi) kaydını{' '}
              <strong>{getStatusMeta(pendingAction.targetStatus).label}</strong> durumuna almak istiyor musunuz?
            </p>

            {pendingAction.overrideWarning && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 font-accent text-xs flex items-start gap-2">
                <AlertTriangle size={16} className="flex-shrink-0 mt-0.5 text-amber-600" />
                <span>{pendingAction.overrideWarning}</span>
              </div>
            )}

            <div>
              <label className="block font-accent text-xs font-bold text-[#111] mb-1">
                Admin Notu (İsteğe bağlı)
              </label>
              <input
                type="text"
                value={actionAdminNote}
                onChange={(e) => setActionAdminNote(e.target.value)}
                placeholder="Örn: Cam kenarı 4 numaralı masa ayrıldı"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 font-accent text-xs"
              />
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-300 font-accent text-xs font-bold cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => confirmStatusChange(Boolean(pendingAction.overrideWarning))}
                className="flex-1 py-2.5 rounded-xl bg-[#0A1F5C] hover:bg-[#001a45] text-white font-accent text-xs font-bold cursor-pointer"
              >
                {actionBusy
                  ? 'Kaydediliyor...'
                  : pendingAction.overrideWarning
                    ? 'Yine de Onayla'
                    : 'Onayla ve Kaydet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

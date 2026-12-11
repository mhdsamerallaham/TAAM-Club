import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Check,
  Clock,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldOff,
  Sliders,
  UserCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import { adminStaffFetch, downloadAdminExcel, getCachedAdminStaff } from './api';
import { toIstanbulParts } from './attendanceCalc';
import AdminStaffAnalytics from './AdminStaffAnalytics';
import type {
  ConsentDocument,
  MonthlyAttendanceSummary,
  StaffEmployeePublic,
  StaffPosition,
  StaffSlotConfig,
} from './types';

interface EmployeeWithSummary extends StaffEmployeePublic {
  summary: MonthlyAttendanceSummary;
}

interface DayPanelData {
  date: string;
  cutoffTime: string;
  isPastCutoff: boolean;
  isClosedDay: boolean;
  checkedIn: {
    employeeId: string;
    personel_no: string | null;
    full_name: string;
    position_name: string | null;
    firstInTime: string | null;
    lastOutTime: string | null;
    countedSlot: string | null;
    lateMinutes: number;
    isOnTime: boolean;
    status: string;
    isAfterCutoff: boolean;
  }[];
  onLeave: {
    employeeId: string;
    personel_no: string | null;
    full_name: string;
    position_name: string | null;
    leaveSource: 'auto' | 'manual';
  }[];
  pendingCheckIn: {
    employeeId: string;
    personel_no: string | null;
    full_name: string;
    position_name: string | null;
  }[];
}

interface AdminOverviewResponse {
  month: string;
  todayIstanbul: string;
  selectedDay: string;
  dayPanel: DayPanelData;
  employees: EmployeeWithSummary[];
  anonymousSummary: MonthlyAttendanceSummary | null;
  positionSummary: {
    positionName: string;
    employeeCount: number;
    totalWorkedMinutes: number;
    overtimeMinutes: number;
  }[];
  positions: StaffPosition[];
  slotConfigs: StaffSlotConfig[];
  currentSlotConfig: StaffSlotConfig;
  kioskSessions: {
    id: string;
    device_label: string;
    created_at: string;
    last_seen_at: string;
    revoked_at: string | null;
  }[];
  auditLogs: {
    id: string;
    actor_type: string;
    actor_id: string;
    action: string;
    target_id: string | null;
    created_at: string;
  }[];
  settings: Record<string, string>;
  consentDocuments: ConsentDocument[];
}

type SubTab = 'employees' | 'analytics' | 'positions_slots' | 'settings';

const WEEKDAY_CHIPS = [
  { id: 1, label: 'Pzt' },
  { id: 2, label: 'Sal' },
  { id: 3, label: 'Çar' },
  { id: 4, label: 'Per' },
  { id: 5, label: 'Cum' },
  { id: 6, label: 'Cmt' },
  { id: 0, label: 'Paz' },
];

export default function AdminStaffTab() {
  const todayIstanbul = toIstanbulParts(new Date()).dateStr;
  const defaultMonth = todayIstanbul.slice(0, 7);
  const initialOverviewUrl = `/api/staff/admin?action=overview&month=${encodeURIComponent(defaultMonth)}&day=${encodeURIComponent(todayIstanbul)}`;
  const cachedInitial = getCachedAdminStaff<AdminOverviewResponse>(initialOverviewUrl);

  const [subTab, setSubTab] = useState<SubTab>('employees');
  const [month, setMonth] = useState(defaultMonth);
  const [selectedDay, setSelectedDay] = useState(todayIstanbul);
  const [data, setData] = useState<AdminOverviewResponse | null>(cachedInitial);
  const [loading, setLoading] = useState(!cachedInitial);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Filtreler
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'inactive'>('all');
  const [positionFilter, setPositionFilter] = useState('all');

  // Geçici şifre kutusu
  const [tempPwdInfo, setTempPwdInfo] = useState<{ name: string; password: string } | null>(null);

  // Formlar
  const [newPosName, setNewPosName] = useState('');
  const [slotForm, setSlotForm] = useState<{
    effective_from: string;
    slot1: string;
    slot2: string;
    slot3: string;
    slot_window_minutes: number;
    daily_standard_hours: number;
    late_tolerance_minutes: number;
    late_start_mode: 'actual' | 'slot';
    early_before_first_slot_to_first: boolean;
    leave_cutoff_time: string;
    after_cutoff_checkin_mode: 'accept_flagged' | 'reject';
    closed_weekdays: number[];
    weekly_target_hours: number;
  }>({
    effective_from: todayIstanbul,
    slot1: '10:00',
    slot2: '12:00',
    slot3: '14:00',
    slot_window_minutes: 60,
    daily_standard_hours: 8,
    late_tolerance_minutes: 0,
    late_start_mode: 'actual',
    early_before_first_slot_to_first: true,
    leave_cutoff_time: '16:00',
    after_cutoff_checkin_mode: 'accept_flagged',
    closed_weekdays: [],
    weekly_target_hours: 45,
  });

  const [manualForm, setManualForm] = useState({
    employeeId: '',
    type: 'out' as 'in' | 'out',
    dateTimeLocal: '',
    reason: '',
  });
  const [consentForm, setConsentForm] = useState({
    document_type: 'kvkk_aydinlatma' as 'kvkk_aydinlatma' | 'personel_sozlesme',
    version: '1.1',
    title: '',
    content: '',
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 4000);
  }, []);

  const syncSlotForm = useCallback((cfg: StaffSlotConfig, effectiveDefault: string) => {
    setSlotForm({
      effective_from: effectiveDefault,
      slot1: cfg.entry_slots[0] || '10:00',
      slot2: cfg.entry_slots[1] || '12:00',
      slot3: cfg.entry_slots[2] || '14:00',
      slot_window_minutes: cfg.slot_window_minutes,
      daily_standard_hours: cfg.daily_standard_hours,
      late_tolerance_minutes: cfg.late_tolerance_minutes,
      late_start_mode: cfg.late_start_mode,
      early_before_first_slot_to_first: cfg.early_before_first_slot_to_first,
      leave_cutoff_time: cfg.leave_cutoff_time,
      after_cutoff_checkin_mode: cfg.after_cutoff_checkin_mode,
      closed_weekdays: cfg.closed_weekdays ?? [],
      weekly_target_hours: cfg.weekly_target_hours,
    });
  }, []);

  const loadOverview = useCallback(
    async (targetMonth: string, targetDay: string) => {
      setError('');
      try {
        const res = await adminStaffFetch<AdminOverviewResponse>(
          `/api/staff/admin?action=overview&month=${encodeURIComponent(targetMonth)}&day=${encodeURIComponent(targetDay)}`,
          { bypassCache: true },
        );
        setData(res);
        syncSlotForm(res.currentSlotConfig, res.todayIstanbul);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Personel verileri yüklenemedi.');
      } finally {
        setLoading(false);
      }
    },
    [syncSlotForm],
  );

  useEffect(() => {
    let active = true;
    adminStaffFetch<AdminOverviewResponse>(
      `/api/staff/admin?action=overview&month=${encodeURIComponent(month)}&day=${encodeURIComponent(selectedDay)}`,
    )
      .then((res) => {
        if (!active) return;
        setData(res);
        syncSlotForm(res.currentSlotConfig, res.todayIstanbul);
        setError('');
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Personel verileri yüklenemedi.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month, selectedDay, syncSlotForm]);

  const filteredEmployees = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    return data.employees.filter((e) => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (positionFilter !== 'all' && (e.position_id || '') !== positionFilter) return false;
      if (q) {
        const hay = `${e.personel_no || ''} ${e.full_name} ${e.position_name || ''} ${e.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, searchQuery, statusFilter, positionFilter]);

  async function handleApprove(empId: string) {
    try {
      const res = await adminStaffFetch<{ personelNo: string }>('/api/staff/admin?action=approve', {
        method: 'POST',
        body: { employeeId: empId },
      });
      showToast(`Personel onaylandı. Atanan Sicil No: ${res.personelNo}`);
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Onay başarısız.');
    }
  }

  async function handleUpdateEmployee(
    employeeId: string,
    patch: { status?: 'pending' | 'active' | 'inactive'; positionId?: string | null; email?: string },
  ) {
    try {
      await adminStaffFetch('/api/staff/admin?action=update-employee', {
        method: 'POST',
        body: { employeeId, ...patch },
      });
      showToast('Personel bilgisi güncellendi.');
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncelleme başarısız.');
    }
  }

  async function handleResetPassword(emp: EmployeeWithSummary) {
    if (!window.confirm(`${emp.full_name} için tek kullanımlık geçici şifre üretilsin mi?`)) return;
    try {
      const res = await adminStaffFetch<{ temporaryPassword: string }>(
        '/api/staff/admin?action=reset-password',
        { method: 'POST', body: { employeeId: emp.id } },
      );
      setTempPwdInfo({ name: emp.full_name, password: res.temporaryPassword });
      showToast('Geçici şifre üretildi (yalnızca bir kez gösterilir).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre sıfırlanamadı.');
    }
  }

  async function handleCreatePosition(e: React.FormEvent) {
    e.preventDefault();
    if (!newPosName.trim()) return;
    try {
      await adminStaffFetch('/api/staff/admin?action=positions', {
        method: 'POST',
        body: { mode: 'create', name: newPosName.trim() },
      });
      setNewPosName('');
      showToast('Yeni pozisyon eklendi.');
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pozisyon eklenemedi.');
    }
  }

  async function handleTogglePosition(pos: StaffPosition) {
    try {
      await adminStaffFetch('/api/staff/admin?action=positions', {
        method: 'POST',
        body: { mode: 'update', id: pos.id, is_active: !pos.is_active },
      });
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pozisyon güncellenemedi.');
    }
  }

  async function handleSaveSlotConfig(e: React.FormEvent) {
    e.preventDefault();
    try {
      const entry_slots = [slotForm.slot1, slotForm.slot2, slotForm.slot3]
        .map((s) => s.trim())
        .filter((s) => /^\d{2}:\d{2}$/.test(s));

      await adminStaffFetch('/api/staff/admin?action=save-slot-config', {
        method: 'POST',
        body: {
          effective_from: slotForm.effective_from,
          entry_slots,
          slot_window_minutes: Number(slotForm.slot_window_minutes),
          daily_standard_hours: Number(slotForm.daily_standard_hours),
          late_tolerance_minutes: Number(slotForm.late_tolerance_minutes),
          late_start_mode: slotForm.late_start_mode,
          early_before_first_slot_to_first: slotForm.early_before_first_slot_to_first,
          leave_cutoff_time: slotForm.leave_cutoff_time,
          after_cutoff_checkin_mode: slotForm.after_cutoff_checkin_mode,
          closed_weekdays: slotForm.closed_weekdays,
          weekly_target_hours: Number(slotForm.weekly_target_hours),
        },
      });
      showToast(`${slotForm.effective_from} tarihinden itibaren geçerli ayarlar kaydedildi.`);
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ayarlar kaydedilemedi.');
    }
  }

  async function handleManualLeave(employeeId: string, fullName: string) {
    try {
      await adminStaffFetch('/api/staff/admin?action=manual-leave', {
        method: 'POST',
        body: { employeeId, leaveDate: selectedDay, reason: 'yönetici_manuel_izinli' },
      });
      showToast(`${fullName} — ${selectedDay} için izinli işaretlendi.`);
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İzinli kaydı eklenemedi.');
    }
  }

  async function handleRevokeLeave(employeeId: string, fullName: string) {
    try {
      await adminStaffFetch('/api/staff/admin?action=revoke-leave', {
        method: 'POST',
        body: { employeeId, leaveDate: selectedDay, reason: 'yönetici_iptali' },
      });
      showToast(`${fullName} — ${selectedDay} izinli kaydı iptal edildi.`);
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İzinli kaydı iptal edilemedi.');
    }
  }

  async function handleManualAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (!manualForm.employeeId || !manualForm.dateTimeLocal || !manualForm.reason.trim()) return;
    try {
      const isoUtc = new Date(`${manualForm.dateTimeLocal}:00+03:00`).toISOString();
      await adminStaffFetch('/api/staff/admin?action=manual-attendance', {
        method: 'POST',
        body: {
          mode: 'add',
          employeeId: manualForm.employeeId,
          type: manualForm.type,
          atUtc: isoUtc,
          reason: manualForm.reason.trim(),
        },
      });
      setManualForm({ employeeId: '', type: 'out', dateTimeLocal: '', reason: '' });
      showToast('Manuel kayıt eklendi ve denetim kaydına yazıldı.');
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Manuel kayıt eklenemedi.');
    }
  }

  async function handleSaveSettings(patch: Record<string, string>) {
    try {
      await adminStaffFetch('/api/staff/admin?action=settings', {
        method: 'POST',
        body: patch,
      });
      showToast('Ayar kaydedildi.');
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ayar kaydedilemedi.');
    }
  }

  async function handlePublishConsent(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminStaffFetch('/api/staff/admin?action=consents', {
        method: 'POST',
        body: consentForm,
      });
      showToast('Yeni KVKK/sözleşme sürümü yayınlandı.');
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Doküman yayınlanamadı.');
    }
  }

  async function handleRevokeKiosk(sessionId: string) {
    try {
      await adminStaffFetch('/api/staff/admin?action=revoke-kiosk', {
        method: 'POST',
        body: { sessionId },
      });
      showToast('Kiosk oturumu sonlandırıldı.');
      await loadOverview(month, selectedDay);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Oturum sonlandırılamadı.');
    }
  }

  async function handleExportExcel() {
    try {
      await downloadAdminExcel(month);
      showToast(`Excel indirildi (taam-mesai-${month}.xlsx).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Excel indirilemedi.');
    }
  }

  return (
    <div className="space-y-5">
      {/* Üst Başlık ve Hızlı Araçlar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl text-taam-charcoal">
            Personel İşlemleri &amp; Mesai Takibi
          </h2>
          <p className="font-accent text-xs text-taam-gray">
            Sabit giriş saatleri (10:00 / 12:00 / 14:00), günlük 8+ saat ekstra mesai ve 16:00 izinli takibi.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2.5 sm:py-2 rounded-xl border border-taam-tile bg-white font-accent text-xs"
            aria-label="Rapor ayı"
          />
          <button
            type="button"
            onClick={() => void handleExportExcel()}
            className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-emerald-600 text-white font-accent text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-500"
          >
            <Download size={14} /> Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => void loadOverview(month, selectedDay)}
            className="px-3 py-2 rounded-xl border border-taam-tile bg-white text-taam-gray hover:text-taam-charcoal inline-flex items-center justify-center gap-1.5 font-accent text-xs"
            aria-label="Yenile"
          >
            <RefreshCw size={14} /> <span className="sm:hidden">Yenile</span>
          </button>
          <a
            href="/admin?tab=staff"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl border border-taam-tile bg-white font-accent text-xs text-taam-blue inline-flex items-center justify-center gap-1.5"
          >
            Yeni Sekme <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* ═══ BUGÜN / GÜNLÜK DURUM PANELİ (Sade & Hızlı) ═══ */}
      {data?.dayPanel && (
        <section className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-taam-blue" />
              <h3 className="font-display text-lg text-taam-charcoal">
                {selectedDay === data.todayIstanbul ? 'Bugün' : selectedDay} — Günlük Durum
              </h3>
              {data.dayPanel.isClosedDay && (
                <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 font-accent text-[11px] font-semibold">
                  İşletme Kapalı Günü
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 font-accent text-xs">
              <span className="text-taam-gray">
                Kesim: <strong>{data.dayPanel.cutoffTime}</strong>
              </span>
              <input
                type="date"
                value={selectedDay}
                max={data.todayIstanbul}
                onChange={(e) => {
                  if (e.target.value) setSelectedDay(e.target.value);
                }}
                className="px-2.5 py-1.5 rounded-xl border border-taam-tile bg-white text-xs"
                aria-label="Gün seçin"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 font-accent text-xs">
            {/* (a) Giriş Yapanlar */}
            <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-emerald-900">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck size={15} /> Giriş Yapanlar
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {data.dayPanel.checkedIn.length}
                </span>
              </div>
              {data.dayPanel.checkedIn.length === 0 ? (
                <p className="text-taam-gray text-[11px]">Henüz giriş yapan yok.</p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {data.dayPanel.checkedIn.map((item) => (
                    <div
                      key={item.employeeId}
                      className="bg-white rounded-lg px-2.5 py-2 border border-emerald-100 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-taam-charcoal truncate">{item.full_name}</div>
                        <div className="text-[11px] text-taam-gray">
                          {item.position_name || '—'} · Gerçek: {item.firstInTime}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="font-bold text-taam-blue">{item.countedSlot}</div>
                        <div
                          className={`text-[10px] font-semibold ${
                            item.lateMinutes > 0 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {item.lateMinutes > 0 ? `+${item.lateMinutes} dk geç` : 'Zamanında'}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* (b) İzinliler (Kesim sonrası veya manuel) */}
            <div className="rounded-xl bg-sky-50/50 border border-sky-200/80 p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-sky-900">
                <span className="inline-flex items-center gap-1.5">
                  <UserMinus size={15} /> İzinliler
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                  {data.dayPanel.onLeave.length}
                </span>
              </div>
              {data.dayPanel.onLeave.length === 0 ? (
                <p className="text-taam-gray text-[11px]">
                  {data.dayPanel.isPastCutoff
                    ? 'Bu gün için izinli personel yok.'
                    : `Kesim saati (${data.dayPanel.cutoffTime}) henüz geçmedi.`}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {data.dayPanel.onLeave.map((item) => (
                    <div
                      key={item.employeeId}
                      className="bg-white rounded-lg px-2.5 py-2 border border-sky-100 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-taam-charcoal truncate">{item.full_name}</div>
                        <div className="text-[11px] text-taam-gray">
                          {item.position_name || '—'} · {item.leaveSource === 'manual' ? 'Manuel' : 'Otomatik'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleRevokeLeave(item.employeeId, item.full_name)}
                        className="px-2 py-1 rounded-lg border border-sky-200 text-sky-800 hover:bg-sky-50 text-[10px] font-semibold flex-shrink-0"
                      >
                        İptal Et
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* (c) Henüz Giriş Yapmayanlar (Kesim öncesi) */}
            <div className="rounded-xl bg-taam-off-white border border-taam-tile p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-taam-charcoal">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} /> Henüz Giriş Yapmayanlar
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white border border-taam-tile text-taam-gray">
                  {data.dayPanel.pendingCheckIn.length}
                </span>
              </div>
              {data.dayPanel.pendingCheckIn.length === 0 ? (
                <p className="text-taam-gray text-[11px]">
                  {data.dayPanel.isPastCutoff
                    ? 'Kesim saati geçti; giriş yapmayanlar İzinliler listesinde.'
                    : 'Tüm aktif personeller giriş yaptı.'}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {data.dayPanel.pendingCheckIn.map((item) => (
                    <div
                      key={item.employeeId}
                      className="bg-white rounded-lg px-2.5 py-2 border border-taam-tile/70 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-taam-charcoal truncate">{item.full_name}</div>
                        <div className="text-[11px] text-taam-gray">
                          {item.position_name || '—'} · Henüz giriş yok
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleManualLeave(item.employeeId, item.full_name)}
                        className="px-2 py-1 rounded-lg border border-taam-tile text-taam-gray hover:text-taam-blue text-[10px] font-semibold flex-shrink-0"
                      >
                        İzinli Yap
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Alt Sekmeler */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-taam-tile font-accent text-xs -mx-1 px-1">
        {[
          { id: 'employees', label: 'Personel Listesi', icon: Users },
          { id: 'analytics', label: 'Analiz & Performans', icon: BarChart3 },
          { id: 'positions_slots', label: 'Pozisyonlar & Giriş Ayarları', icon: Clock },
          { id: 'settings', label: 'Ayarlar, KVKK & Kiosk', icon: Sliders },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as SubTab)}
              className={`px-3.5 py-2.5 rounded-xl font-semibold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition-colors ${
                subTab === item.id
                  ? 'bg-taam-blue text-white shadow-xs'
                  : 'bg-white border border-taam-tile text-taam-gray hover:text-taam-charcoal'
              }`}
            >
              <Icon size={14} /> {item.label}
            </button>
          );
        })}
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-accent">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs font-accent">
          {error}
        </div>
      )}

      {tempPwdInfo && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="font-accent text-xs text-amber-950">
            <strong>{tempPwdInfo.name}</strong> için geçici şifre (yalnızca bir kez gösterilir):{' '}
            <code className="bg-white px-2.5 py-1 rounded border border-amber-300 font-bold text-sm ml-1">
              {tempPwdInfo.password}
            </code>
          </div>
          <button
            type="button"
            onClick={() => setTempPwdInfo(null)}
            className="px-3 py-1.5 rounded-lg bg-amber-900 text-white text-xs font-accent font-semibold"
          >
            Not Aldım, Kapat
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-taam-tile p-4 h-20" />
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3">
            <div className="h-4 bg-taam-tile/60 rounded w-1/3" />
            <div className="h-10 bg-taam-tile/40 rounded" />
          </div>
        </div>
      ) : !data ? null : (
        <>
          {/* ─── 1. PERSONEL LİSTESİ (Vardiya yok) ─── */}
          {subTab === 'employees' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3 items-center bg-white p-4 rounded-2xl border border-taam-tile">
                <div className="relative flex-1 min-w-[200px]">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-taam-gray" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ad, personel no (P-0001), pozisyon veya telefon ara..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-taam-tile font-accent text-xs"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'pending' | 'active' | 'inactive')}
                  className="px-3 py-2 rounded-xl border border-taam-tile font-accent text-xs bg-white"
                >
                  <option value="all">Tüm Durumlar</option>
                  <option value="pending">Onay Bekleyenler</option>
                  <option value="active">Aktifler</option>
                  <option value="inactive">Pasifler</option>
                </select>
                <select
                  value={positionFilter}
                  onChange={(e) => setPositionFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-taam-tile font-accent text-xs bg-white"
                >
                  <option value="all">Tüm Pozisyonlar</option>
                  {data.positions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mobil Kartlar */}
              <div className="md:hidden space-y-3 font-accent">
                {filteredEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-taam-blue/10 text-taam-blue font-mono text-xs font-bold">
                            {emp.personel_no || '—'}
                          </span>
                          <span className="font-bold text-sm text-taam-charcoal">{emp.full_name}</span>
                        </div>
                        <div className="text-xs text-taam-gray mt-1 space-y-0.5">
                          <div>
                            <a href={`tel:${emp.phone}`} className="text-taam-charcoal font-medium">
                              {emp.phone}
                            </a>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = window.prompt(`${emp.full_name} yeni e-posta:`, emp.email || '');
                              if (next && next.includes('@')) {
                                void handleUpdateEmployee(emp.id, { email: next.trim() });
                              }
                            }}
                            className="text-taam-blue hover:underline text-xs"
                          >
                            {emp.email || 'E-posta ekle/düzelt'}
                          </button>
                        </div>
                      </div>
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          emp.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : emp.status === 'pending'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {emp.status === 'active' ? 'Aktif' : emp.status === 'pending' ? 'Beklemede' : 'Pasif'}
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] text-taam-gray font-semibold mb-1">Pozisyon</label>
                      <select
                        value={emp.position_id || ''}
                        onChange={(e) =>
                          void handleUpdateEmployee(emp.id, { positionId: e.target.value || null })
                        }
                        className="w-full px-3 py-2 rounded-xl border border-taam-tile bg-white text-xs font-medium"
                      >
                        <option value="">Atanmamış</option>
                        {data.positions
                          .filter((p) => p.is_active || p.id === emp.position_id)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {emp.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => void handleApprove(emp.id)}
                          className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <Check size={14} /> Onayla
                        </button>
                      )}
                      {emp.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateEmployee(emp.id, { status: 'inactive' })}
                          className="py-2.5 px-3 rounded-xl border border-taam-tile text-taam-gray hover:text-red-600 text-xs font-semibold"
                        >
                          Pasife Al
                        </button>
                      )}
                      {emp.status === 'inactive' && (
                        <button
                          type="button"
                          onClick={() => void handleUpdateEmployee(emp.id, { status: 'active' })}
                          className="py-2.5 px-3 rounded-xl bg-taam-blue text-white text-xs font-semibold"
                        >
                          Aktifleştir
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleResetPassword(emp)}
                        className="py-2.5 px-3 rounded-xl border border-taam-tile text-taam-charcoal text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <KeyRound size={14} /> Şifre Sıfırla
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Masaüstü Tablo */}
              <div className="hidden md:block bg-white rounded-2xl border border-taam-tile overflow-x-auto">
                <table className="w-full text-left font-accent text-xs">
                  <thead className="bg-taam-off-white text-taam-gray border-b border-taam-tile">
                    <tr>
                      <th className="p-3">Personel No</th>
                      <th className="p-3">Ad Soyad</th>
                      <th className="p-3">Pozisyon</th>
                      <th className="p-3">İletişim</th>
                      <th className="p-3">Durum</th>
                      <th className="p-3 text-right">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-taam-tile">
                    {filteredEmployees.map((emp) => (
                      <tr key={emp.id}>
                        <td className="p-3 font-bold text-taam-blue">{emp.personel_no || '—'}</td>
                        <td className="p-3 font-semibold text-taam-charcoal">{emp.full_name}</td>
                        <td className="p-3">
                          <select
                            value={emp.position_id || ''}
                            onChange={(e) =>
                              void handleUpdateEmployee(emp.id, { positionId: e.target.value || null })
                            }
                            className="px-2 py-1 rounded-lg border border-taam-tile bg-white text-xs"
                          >
                            <option value="">Atanmamış</option>
                            {data.positions
                              .filter((p) => p.is_active || p.id === emp.position_id)
                              .map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name}
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="p-3 text-taam-gray">
                          <div>{emp.phone}</div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = window.prompt(`${emp.full_name} yeni e-posta:`, emp.email || '');
                              if (next && next.includes('@')) {
                                void handleUpdateEmployee(emp.id, { email: next.trim() });
                              }
                            }}
                            className="text-taam-blue hover:underline text-[11px]"
                          >
                            {emp.email || 'E-posta ekle/düzelt'}
                          </button>
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              emp.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : emp.status === 'pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-gray-200 text-gray-700'
                            }`}
                          >
                            {emp.status === 'active' ? 'Aktif' : emp.status === 'pending' ? 'Beklemede' : 'Pasif'}
                          </span>
                        </td>
                        <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                          {emp.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void handleApprove(emp.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold inline-flex items-center gap-1"
                            >
                              <Check size={12} /> Onayla
                            </button>
                          )}
                          {emp.status === 'active' && (
                            <button
                              type="button"
                              onClick={() => void handleUpdateEmployee(emp.id, { status: 'inactive' })}
                              className="px-2.5 py-1.5 rounded-lg border border-taam-tile text-taam-gray hover:text-red-600"
                            >
                              Pasife Al
                            </button>
                          )}
                          {emp.status === 'inactive' && (
                            <button
                              type="button"
                              onClick={() => void handleUpdateEmployee(emp.id, { status: 'active' })}
                              className="px-2.5 py-1.5 rounded-lg bg-taam-blue text-white"
                            >
                              Aktifleştir
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleResetPassword(emp)}
                            className="px-2.5 py-1.5 rounded-lg border border-taam-tile text-taam-charcoal inline-flex items-center gap-1"
                            title="Geçici şifre üret"
                          >
                            <KeyRound size={12} /> Şifre Sıfırla
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ─── 2. ANALİZ & PERFORMANS ─── */}
          {subTab === 'analytics' && (
            <AdminStaffAnalytics
              employees={data.employees}
              positions={data.positions}
              anonymousSummary={data.anonymousSummary}
              positionSummary={data.positionSummary}
              manualForm={manualForm}
              setManualForm={setManualForm}
              onSubmitManual={handleManualAttendance}
            />
          )}

          {/* ─── 3. POZİSYONLAR & GİRİŞ SAATLERİ AYARLARI ─── */}
          {subTab === 'positions_slots' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Giriş Saatleri ve Hesap Ayarları Kartı */}
              <form
                onSubmit={handleSaveSlotConfig}
                className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4 font-accent text-xs"
              >
                <div>
                  <h3 className="font-display text-xl text-taam-charcoal">
                    Giriş Saatleri ve Hesap Ayarları
                  </h3>
                  <p className="text-taam-gray mt-0.5">
                    Varsayılanlar hazırdır; değişiklikler yalnızca seçilen tarihten itibaren geçerli olur, geçmiş ayları değiştirmez.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">1. Giriş</label>
                    <input
                      type="time"
                      value={slotForm.slot1}
                      onChange={(e) => setSlotForm((p) => ({ ...p, slot1: e.target.value }))}
                      className="w-full px-2.5 py-2 rounded-xl border border-taam-tile"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">2. Giriş</label>
                    <input
                      type="time"
                      value={slotForm.slot2}
                      onChange={(e) => setSlotForm((p) => ({ ...p, slot2: e.target.value }))}
                      className="w-full px-2.5 py-2 rounded-xl border border-taam-tile"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">3. Giriş</label>
                    <input
                      type="time"
                      value={slotForm.slot3}
                      onChange={(e) => setSlotForm((p) => ({ ...p, slot3: e.target.value }))}
                      className="w-full px-2.5 py-2 rounded-xl border border-taam-tile"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">Günlük Standart (sa)</label>
                    <input
                      type="number"
                      step="0.5"
                      min={1}
                      max={16}
                      value={slotForm.daily_standard_hours}
                      onChange={(e) =>
                        setSlotForm((p) => ({ ...p, daily_standard_hours: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                    />
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">Geç Toleransı (dk)</label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={slotForm.late_tolerance_minutes}
                      onChange={(e) =>
                        setSlotForm((p) => ({ ...p, late_tolerance_minutes: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                    />
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">İzinli Kesim Saati</label>
                    <input
                      type="time"
                      value={slotForm.leave_cutoff_time}
                      onChange={(e) =>
                        setSlotForm((p) => ({ ...p, leave_cutoff_time: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                    />
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">Haftalık Hedef (sa)</label>
                    <input
                      type="number"
                      min={1}
                      max={84}
                      value={slotForm.weekly_target_hours}
                      onChange={(e) =>
                        setSlotForm((p) => ({ ...p, weekly_target_hours: Number(e.target.value) }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                    />
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">Kesim Sonrası Giriş</label>
                    <select
                      value={slotForm.after_cutoff_checkin_mode}
                      onChange={(e) =>
                        setSlotForm((p) => ({
                          ...p,
                          after_cutoff_checkin_mode: e.target.value as 'accept_flagged' | 'reject',
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-taam-tile bg-white"
                    >
                      <option value="accept_flagged">Kabul et &amp; işaretle (Önerilen)</option>
                      <option value="reject">Reddet (Yöneticiye yönlendir)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">Geç Gelenin Sayımı</label>
                    <select
                      value={slotForm.late_start_mode}
                      onChange={(e) =>
                        setSlotForm((p) => ({
                          ...p,
                          late_start_mode: e.target.value as 'actual' | 'slot',
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-taam-tile bg-white"
                    >
                      <option value="actual">Gerçek girişten başla</option>
                      <option value="slot">Sabit saatten başla (geç sadece kayıt)</option>
                    </select>
                  </div>
                </div>

                {/* Opsiyonel İşletme Kapalı Günleri */}
                <div>
                  <label className="block text-taam-gray font-semibold mb-1.5">
                    İşletme Kapalı Günleri (Opsiyonel — izinli yazılmaz)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAY_CHIPS.map((d) => {
                      const active = slotForm.closed_weekdays.includes(d.id);
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() =>
                            setSlotForm((p) => ({
                              ...p,
                              closed_weekdays: active
                                ? p.closed_weekdays.filter((x) => x !== d.id)
                                : [...p.closed_weekdays, d.id],
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border font-semibold ${
                            active
                              ? 'bg-taam-blue text-white border-taam-blue'
                              : 'bg-taam-off-white text-taam-gray border-taam-tile'
                          }`}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3 pt-2 border-t border-taam-tile">
                  <div>
                    <label className="block text-taam-gray font-semibold mb-1">
                      Şu Tarihten İtibaren Geçerli
                    </label>
                    <input
                      type="date"
                      value={slotForm.effective_from}
                      onChange={(e) => setSlotForm((p) => ({ ...p, effective_from: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-taam-tile"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-taam-blue text-white font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save size={14} /> Ayarları Kaydet
                  </button>
                </div>
              </form>

              {/* Pozisyonlar */}
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
                <h3 className="font-display text-xl text-taam-charcoal">Pozisyonlar</h3>
                <div className="space-y-2 font-accent text-xs">
                  {data.positions.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-taam-off-white border border-taam-tile flex items-center justify-between"
                    >
                      <span className={p.is_active ? 'font-semibold text-taam-charcoal' : 'line-through text-taam-gray'}>
                        {p.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleTogglePosition(p)}
                        className="px-2.5 py-1 rounded-lg border border-taam-tile bg-white text-[11px]"
                      >
                        {p.is_active ? 'Pasife Al' : 'Aktifleştir'}
                      </button>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleCreatePosition} className="flex gap-2 pt-3 border-t border-taam-tile">
                  <input
                    type="text"
                    value={newPosName}
                    onChange={(e) => setNewPosName(e.target.value)}
                    placeholder="Yeni pozisyon adı (örn. Şef)"
                    className="flex-1 px-3 py-2 rounded-xl border border-taam-tile font-accent text-xs"
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-taam-blue text-white font-accent text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Plus size={14} /> Ekle
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ─── 4. AYARLAR, KVKK & KİOSK ─── */}
          {subTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4 font-accent text-xs">
                <h3 className="font-display text-xl text-taam-charcoal">Kiosk &amp; Güvenlik Ayarları</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-taam-off-white border border-taam-tile space-y-2">
                    <div className="font-semibold">QR Geçerlilik Süresi (sn)</div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={15}
                        max={120}
                        defaultValue={data.settings.qr_ttl_seconds || '45'}
                        onBlur={(e) => void handleSaveSettings({ qr_ttl_seconds: e.target.value })}
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-taam-tile bg-white"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-taam-off-white border border-taam-tile space-y-2">
                    <div className="font-semibold">Kiosk Soyad Kısaltma</div>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={data.settings.kiosk_mask_surname === 'true'}
                        onChange={(e) =>
                          void handleSaveSettings({ kiosk_mask_surname: String(e.target.checked) })
                        }
                      />
                      Açık (&ldquo;Ahmet Y.&rdquo; şeklinde göster)
                    </label>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3 font-accent text-xs">
                <h3 className="font-display text-xl text-taam-charcoal">Aktif Kiosk Cihazları</h3>
                {data.kioskSessions.length === 0 ? (
                  <p className="text-taam-gray">Kayıtlı kiosk oturumu yok.</p>
                ) : (
                  <div className="divide-y divide-taam-tile">
                    {data.kioskSessions.map((ks) => (
                      <div key={ks.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-semibold text-taam-charcoal">{ks.device_label}</div>
                          <div className="text-taam-gray text-[11px]">
                            Son görülme: {ks.last_seen_at.slice(0, 16).replace('T', ' ')}
                          </div>
                        </div>
                        {ks.revoked_at ? (
                          <span className="text-red-600 font-semibold">Sonlandırıldı</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRevokeKiosk(ks.id)}
                            className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 inline-flex items-center gap-1"
                          >
                            <ShieldOff size={13} /> Oturumu Sonlandır
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handlePublishConsent}
                className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3 font-accent text-xs"
              >
                <div className="flex items-center gap-2">
                  <FileText size={16} className="text-taam-blue" />
                  <h3 className="font-display text-xl text-taam-charcoal">
                    KVKK Aydınlatma Metni &amp; Sözleşme Sürümü Yayınla
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={consentForm.document_type}
                    onChange={(e) =>
                      setConsentForm((p) => ({
                        ...p,
                        document_type: e.target.value as 'kvkk_aydinlatma' | 'personel_sozlesme',
                      }))
                    }
                    className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
                  >
                    <option value="kvkk_aydinlatma">KVKK Aydınlatma Metni</option>
                    <option value="personel_sozlesme">Personel Sözleşme Onayı</option>
                  </select>
                  <input
                    type="text"
                    value={consentForm.version}
                    onChange={(e) => setConsentForm((p) => ({ ...p, version: e.target.value }))}
                    placeholder="Sürüm (örn. 1.1)"
                    className="px-3 py-2 rounded-xl border border-taam-tile"
                    required
                  />
                  <input
                    type="text"
                    value={consentForm.title}
                    onChange={(e) => setConsentForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Doküman Başlığı"
                    className="px-3 py-2 rounded-xl border border-taam-tile"
                    required
                  />
                </div>
                <textarea
                  rows={4}
                  value={consentForm.content}
                  onChange={(e) => setConsentForm((p) => ({ ...p, content: e.target.value }))}
                  placeholder="Güncel hukuki metni buraya yapıştırın..."
                  className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  required
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-taam-blue text-white font-semibold">
                  Yeni Sürümü Yayınla
                </button>
              </form>

              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-2 font-accent text-xs">
                <h3 className="font-display text-lg text-taam-charcoal">Son Denetim Kayıtları (Audit Log)</h3>
                <div className="max-h-56 overflow-y-auto divide-y divide-taam-tile">
                  {data.auditLogs.map((al) => (
                    <div key={al.id} className="py-2 flex justify-between gap-2">
                      <span>
                        <strong>{al.action}</strong> · {al.actor_type}:{al.actor_id}
                      </span>
                      <span className="text-taam-gray whitespace-nowrap">
                        {al.created_at.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

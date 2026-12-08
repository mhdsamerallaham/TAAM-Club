import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Download,
  ExternalLink,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  ShieldOff,
  Sliders,
  Users,
  BarChart3,
  Clock,
  FileText,
} from 'lucide-react';
import { adminStaffFetch, downloadAdminExcel, getCachedAdminStaff } from './api';
import { formatMinutesAsHours, toIstanbulParts } from './attendanceCalc';
import AdminShiftScheduler from './AdminShiftScheduler';
import type {
  ConsentDocument,
  MonthlyAttendanceSummary,
  StaffEmployeePublic,
  StaffPosition,
  StaffShift,
} from './types';

interface EmployeeWithSummary extends StaffEmployeePublic {
  summary: MonthlyAttendanceSummary;
}

interface AdminOverviewResponse {
  month: string;
  employees: EmployeeWithSummary[];
  anonymousSummary: MonthlyAttendanceSummary | null;
  positionSummary: {
    positionName: string;
    employeeCount: number;
    totalWorkedMinutes: number;
    overtimeMinutes: number;
  }[];
  shifts: StaffShift[];
  positions: StaffPosition[];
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
    details_json: Record<string, unknown>;
    created_at: string;
  }[];
  settings: Record<string, string>;
  consentDocuments: ConsentDocument[];
}

type SubTab = 'employees' | 'schedule' | 'analytics' | 'shifts' | 'settings';

export default function AdminStaffTab() {
  const defaultMonth = toIstanbulParts(new Date()).dateStr.slice(0, 7);
  const initialOverviewUrl = `/api/staff/admin?action=overview&month=${encodeURIComponent(defaultMonth)}`;
  const cachedInitial = getCachedAdminStaff<AdminOverviewResponse>(initialOverviewUrl);
  const [subTab, setSubTab] = useState<SubTab>('employees');
  const [month, setMonth] = useState(defaultMonth);
  const [data, setData] = useState<AdminOverviewResponse | null>(cachedInitial);
  const [loading, setLoading] = useState(!cachedInitial);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Filtreler
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'active' | 'inactive'>('all');
  const [positionFilter, setPositionFilter] = useState('all');
  const [selectedEmpId, setSelectedEmpId] = useState('all');

  // Geçici şifre gösterim kutusu (1 kez gösterilir)
  const [tempPwdInfo, setTempPwdInfo] = useState<{ name: string; password: string } | null>(null);

  // Yeni pozisyon / vardiya / manuel düzeltme formları
  const [newPosName, setNewPosName] = useState('');
  const [shiftForm, setShiftForm] = useState({
    name: '',
    start_time: '',
    end_time: '',
    late_tolerance_min: 10,
    weekly_target_hours: 48,
    weekly_off_day: 0,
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

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 4000);
  };

  const loadOverview = useCallback(async (targetMonth: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await adminStaffFetch<AdminOverviewResponse>(
        `/api/staff/admin?action=overview&month=${encodeURIComponent(targetMonth)}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Personel verileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminStaffFetch<AdminOverviewResponse>(
      `/api/staff/admin?action=overview&month=${encodeURIComponent(month)}`,
    )
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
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
  }, [month]);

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
      showToast(`Personel onaylandı — Sicil No: ${res.personelNo}`);
      await loadOverview(month);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Onay başarısız.');
    }
  }

  async function handleUpdateEmployee(
    employeeId: string,
    patch: { status?: string; shiftId?: string | null; positionId?: string | null; email?: string },
  ) {
    try {
      await adminStaffFetch('/api/staff/admin?action=update-employee', {
        method: 'POST',
        body: { employeeId, ...patch },
      });
      showToast('Personel bilgisi güncellendi.');
      await loadOverview(month);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Güncelleme başarısız.');
    }
  }

  async function handleResetPassword(emp: EmployeeWithSummary) {
    if (!window.confirm(`${emp.full_name} için geçici şifre üretilsin mi? Mevcut oturumları kapatılır.`)) {
      return;
    }
    try {
      const res = await adminStaffFetch<{ temporaryPassword: string }>(
        '/api/staff/admin?action=reset-password',
        { method: 'POST', body: { employeeId: emp.id } },
      );
      setTempPwdInfo({ name: emp.full_name, password: res.temporaryPassword });
      showToast('Geçici şifre üretildi.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre sıfırlanamadı.');
    }
  }

  async function handleAddPosition(e: React.FormEvent) {
    e.preventDefault();
    if (!newPosName.trim()) return;
    try {
      await adminStaffFetch('/api/staff/admin?action=positions', {
        method: 'POST',
        body: { name: newPosName.trim(), is_active: true },
      });
      setNewPosName('');
      showToast('Pozisyon eklendi.');
      await loadOverview(month);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pozisyon eklenemedi.');
    }
  }

  async function handleAddShift(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminStaffFetch('/api/staff/admin?action=shifts', {
        method: 'POST',
        body: {
          name: shiftForm.name,
          start_time: shiftForm.start_time || null,
          end_time: shiftForm.end_time || null,
          late_tolerance_min: Number(shiftForm.late_tolerance_min),
          weekly_target_hours: Number(shiftForm.weekly_target_hours),
          weekly_off_day: Number(shiftForm.weekly_off_day),
        },
      });
      setShiftForm({
        name: '',
        start_time: '',
        end_time: '',
        late_tolerance_min: 10,
        weekly_target_hours: 48,
        weekly_off_day: 0,
      });
      showToast('Vardiya kaydedildi.');
      await loadOverview(month);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vardiya kaydedilemedi.');
    }
  }

  async function handleManualAttendance(e: React.FormEvent) {
    e.preventDefault();
    if (!manualForm.employeeId || !manualForm.dateTimeLocal || !manualForm.reason.trim()) return;
    try {
      // Istanbul yerel saatini ISO UTC'ye çevir (tarayıcı TR'de olduğu için Date parse yeterlidir; +03:00 sabitlenir)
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
      await loadOverview(month);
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
      await loadOverview(month);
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
      showToast('Yeni KVKK/sözleşme sürümü yayınlandı. Personelden bir sonraki girişte onay istenecek.');
      await loadOverview(month);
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
      await loadOverview(month);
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
    <div className="space-y-6">
      {/* Üst Başlık ve Yeni Sekmede Aç */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-taam-charcoal">Personel İşlemleri &amp; Mesai Takibi</h2>
          <p className="font-accent text-xs text-taam-gray">
            QR giriş-çıkış, personel sicil no, vardiya, analiz ve Excel dışa aktarma. (Hesaplamalar takip amaçlıdır, bordro yerine geçmez.)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border border-taam-tile bg-white font-accent text-xs"
            aria-label="Rapor ayı"
          />
          <button
            type="button"
            onClick={() => void handleExportExcel()}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-accent text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-500"
          >
            <Download size={14} /> Excel (.xlsx) İndir
          </button>
          <button
            type="button"
            onClick={() => void loadOverview(month)}
            className="p-2 rounded-xl border border-taam-tile bg-white text-taam-gray hover:text-taam-charcoal"
            aria-label="Yenile"
          >
            <RefreshCw size={15} />
          </button>
          <a
            href="/admin?tab=staff"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl border border-taam-tile bg-white font-accent text-xs text-taam-blue inline-flex items-center gap-1.5"
          >
            Yeni Sekmede Aç <ExternalLink size={13} />
          </a>
        </div>
      </div>

      {/* Alt Sekmeler */}
      <div className="flex flex-wrap gap-2 border-b border-taam-tile pb-3 font-accent text-xs">
        {[
          { id: 'employees', label: 'Personel Listesi', icon: Users },
          { id: 'schedule', label: 'Şift Oluşturucu', icon: CalendarDays },
          { id: 'analytics', label: 'Analiz & Günlük Detay', icon: BarChart3 },
          { id: 'shifts', label: 'Vardiyalar & Pozisyonlar', icon: Clock },
          { id: 'settings', label: 'Ayarlar, KVKK & Kiosk', icon: Sliders },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as SubTab)}
              className={`px-3.5 py-2 rounded-xl font-semibold inline-flex items-center gap-1.5 transition-colors ${
                subTab === item.id
                  ? 'bg-taam-blue text-white'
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

      {/* Tek seferlik geçici şifre uyarısı */}
      {tempPwdInfo && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="font-accent text-xs text-amber-950">
            <strong>{tempPwdInfo.name}</strong> için geçici şifre (yalnızca bir kez gösterilir; ilk girişte değiştirmesi zorunludur):{' '}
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
        <div className="space-y-4 animate-pulse" aria-label="Personel verileri yükleniyor">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-taam-tile p-4 h-20" />
            ))}
          </div>
          <div className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3">
            <div className="h-4 bg-taam-tile/60 rounded w-1/3" />
            <div className="h-10 bg-taam-tile/40 rounded" />
            <div className="h-10 bg-taam-tile/40 rounded" />
            <div className="h-10 bg-taam-tile/40 rounded" />
          </div>
        </div>
      ) : !data ? null : (
        <>
          {/* ─── 1. PERSONEL LİSTESİ ─── */}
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

              <div className="bg-white rounded-2xl border border-taam-tile overflow-x-auto">
                <table className="w-full text-left font-accent text-xs">
                  <thead className="bg-taam-off-white text-taam-gray border-b border-taam-tile">
                    <tr>
                      <th className="p-3">Personel No</th>
                      <th className="p-3">Ad Soyad</th>
                      <th className="p-3">Pozisyon</th>
                      <th className="p-3">Vardiya</th>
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
                        <td className="p-3">
                          <select
                            value={emp.shift_id || ''}
                            onChange={(e) =>
                              void handleUpdateEmployee(emp.id, { shiftId: e.target.value || null })
                            }
                            className="px-2 py-1 rounded-lg border border-taam-tile bg-white text-xs"
                          >
                            <option value="">Seçilmedi</option>
                            {data.shifts.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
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

          {/* ─── 2. ANALİZ & GÜNLÜK DETAY ─── */}
          {subTab === 'analytics' && (
            <div className="space-y-5">
              {/* Pozisyon özeti */}
              {data.positionSummary.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {data.positionSummary.map((ps) => (
                    <div key={ps.positionName} className="bg-white rounded-2xl border border-taam-tile p-4">
                      <div className="font-accent text-xs text-taam-gray">{ps.positionName}</div>
                      <div className="font-display text-2xl text-taam-charcoal mt-1">
                        {formatMinutesAsHours(ps.totalWorkedMinutes)}
                      </div>
                      <div className="font-accent text-[11px] text-emerald-700 mt-0.5">
                        {ps.employeeCount} personel · Ekstra: {formatMinutesAsHours(ps.overtimeMinutes)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Aylık Personel Özet Tablosu */}
              <div className="bg-white rounded-2xl border border-taam-tile overflow-x-auto">
                <table className="w-full text-left font-accent text-xs">
                  <thead className="bg-taam-off-white text-taam-gray border-b border-taam-tile">
                    <tr>
                      <th className="p-3">Personel No</th>
                      <th className="p-3">Ad Soyad</th>
                      <th className="p-3">Pozisyon</th>
                      <th className="p-3">Toplam</th>
                      <th className="p-3">Normal</th>
                      <th className="p-3">Ekstra Mesai</th>
                      <th className="p-3">Geç Kalma</th>
                      <th className="p-3">Eksik Çıkış</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-taam-tile">
                    {data.employees.map((e) => (
                      <tr key={e.id}>
                        <td className="p-3 font-bold text-taam-blue">{e.personel_no || '—'}</td>
                        <td className="p-3 font-semibold text-taam-charcoal">{e.full_name}</td>
                        <td className="p-3 text-taam-gray">{e.position_name || '—'}</td>
                        <td className="p-3 font-bold">{formatMinutesAsHours(e.summary.totalWorkedMinutes)}</td>
                        <td className="p-3">{formatMinutesAsHours(e.summary.regularMinutes)}</td>
                        <td className="p-3 text-emerald-700 font-semibold">
                          {formatMinutesAsHours(e.summary.overtimeMinutes)}
                        </td>
                        <td className="p-3 text-amber-700">
                          {e.summary.lateDays} gün ({e.summary.totalLateMinutes} dk)
                        </td>
                        <td className="p-3 text-red-600 font-semibold">{e.summary.missingOutCount}</td>
                      </tr>
                    ))}
                    {data.anonymousSummary && (
                      <tr className="bg-gray-50 italic">
                        <td className="p-3">—</td>
                        <td className="p-3">Silinmiş personel</td>
                        <td className="p-3">—</td>
                        <td className="p-3">{formatMinutesAsHours(data.anonymousSummary.totalWorkedMinutes)}</td>
                        <td className="p-3">{formatMinutesAsHours(data.anonymousSummary.regularMinutes)}</td>
                        <td className="p-3">{formatMinutesAsHours(data.anonymousSummary.overtimeMinutes)}</td>
                        <td className="p-3">—</td>
                        <td className="p-3">{data.anonymousSummary.missingOutCount}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Manuel Mesai Düzeltme / Ekleme */}
              <form
                onSubmit={handleManualAttendance}
                className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3"
              >
                <h3 className="font-display text-lg text-taam-charcoal">
                  Manuel Giriş / Çıkış Ekleme (Denetim Kayıtlı)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 font-accent text-xs">
                  <select
                    value={manualForm.employeeId}
                    onChange={(e) => setManualForm((p) => ({ ...p, employeeId: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
                    required
                  >
                    <option value="">Personel seçin</option>
                    {data.employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.personel_no ? `${e.personel_no} — ` : ''}
                        {e.full_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={manualForm.type}
                    onChange={(e) => setManualForm((p) => ({ ...p, type: e.target.value as 'in' | 'out' }))}
                    className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
                  >
                    <option value="in">Giriş (IN)</option>
                    <option value="out">Çıkış (OUT)</option>
                  </select>
                  <input
                    type="datetime-local"
                    value={manualForm.dateTimeLocal}
                    onChange={(e) => setManualForm((p) => ({ ...p, dateTimeLocal: e.target.value }))}
                    className="px-3 py-2 rounded-xl border border-taam-tile"
                    required
                  />
                  <input
                    type="text"
                    value={manualForm.reason}
                    onChange={(e) => setManualForm((p) => ({ ...p, reason: e.target.value }))}
                    placeholder="Düzeltme nedeni (zorunlu)"
                    className="px-3 py-2 rounded-xl border border-taam-tile"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-taam-blue text-white font-accent text-xs font-semibold"
                >
                  Manuel Kayıt Ekle
                </button>
              </form>

              {/* Gün Bazında Detay Filtresi */}
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg text-taam-charcoal">Gün Bazında Detay</h3>
                  <select
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-taam-tile font-accent text-xs bg-white"
                  >
                    <option value="all">Tüm Personel</option>
                    {data.employees.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.personel_no ? `${e.personel_no} — ` : ''}
                        {e.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-accent text-xs">
                    <thead className="bg-taam-off-white text-taam-gray border-b border-taam-tile">
                      <tr>
                        <th className="p-2.5">Personel No</th>
                        <th className="p-2.5">Ad Soyad</th>
                        <th className="p-2.5">Pozisyon</th>
                        <th className="p-2.5">Tarih</th>
                        <th className="p-2.5">Giriş</th>
                        <th className="p-2.5">Çıkış</th>
                        <th className="p-2.5">Süre</th>
                        <th className="p-2.5">Geç (dk)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-taam-tile">
                      {data.employees
                        .filter((e) => selectedEmpId === 'all' || e.id === selectedEmpId)
                        .flatMap((e) =>
                          e.summary.dailyRows.map((d) => (
                            <tr key={`${e.id}-${d.dateIstanbul}`}>
                              <td className="p-2.5 font-bold text-taam-blue">{e.personel_no || '—'}</td>
                              <td className="p-2.5 font-semibold">{e.full_name}</td>
                              <td className="p-2.5 text-taam-gray">{e.position_name || '—'}</td>
                              <td className="p-2.5">{d.dateIstanbul}</td>
                              <td className="p-2.5">{d.firstInTime || '-'}</td>
                              <td className="p-2.5">
                                {d.lastOutTime || (d.isMissingOut ? 'Çıkış yok' : '-')}
                              </td>
                              <td className="p-2.5 font-semibold">{formatMinutesAsHours(d.workedMinutes)}</td>
                              <td className="p-2.5 text-amber-700">{d.lateMinutes || 0}</td>
                            </tr>
                          )),
                        )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ─── 3. VARDİYALAR & POZİSYONLAR ─── */}
          {subTab === 'shifts' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
                <h3 className="font-display text-xl text-taam-charcoal">Vardiya Tanımları</h3>
                <div className="space-y-2 font-accent text-xs">
                  {data.shifts.map((s) => (
                    <div key={s.id} className="p-3 rounded-xl bg-taam-off-white border border-taam-tile flex justify-between">
                      <div>
                        <div className="font-semibold text-taam-charcoal">{s.name}</div>
                        <div className="text-taam-gray mt-0.5">
                          {s.start_time && s.end_time ? `${s.start_time.slice(0, 5)} – ${s.end_time.slice(0, 5)}` : 'Esnek (Saatsiz)'} · Tolerans: {s.late_tolerance_min} dk · Hedef: {s.weekly_target_hours} sa
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddShift} className="space-y-2.5 pt-2 border-t border-taam-tile font-accent text-xs">
                  <div className="font-semibold text-taam-charcoal">Yeni Vardiya Ekle</div>
                  <input
                    type="text"
                    value={shiftForm.name}
                    onChange={(e) => setShiftForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Örn: Gece Vardiyası (16:00-00:00)"
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                    required
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={shiftForm.start_time}
                      onChange={(e) => setShiftForm((p) => ({ ...p, start_time: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-taam-tile"
                      aria-label="Başlangıç saati (opsiyonel)"
                    />
                    <input
                      type="time"
                      value={shiftForm.end_time}
                      onChange={(e) => setShiftForm((p) => ({ ...p, end_time: e.target.value }))}
                      className="px-3 py-2 rounded-xl border border-taam-tile"
                      aria-label="Bitiş saati (opsiyonel)"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-taam-gray">Geç Kalma Toleransı (dk)</span>
                      <input
                        type="number"
                        value={shiftForm.late_tolerance_min}
                        onChange={(e) => setShiftForm((p) => ({ ...p, late_tolerance_min: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-taam-gray">Haftalık Hedef (saat)</span>
                      <input
                        type="number"
                        value={shiftForm.weekly_target_hours}
                        onChange={(e) => setShiftForm((p) => ({ ...p, weekly_target_hours: Number(e.target.value) }))}
                        className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-taam-blue text-white font-semibold inline-flex items-center gap-1"
                  >
                    <Plus size={14} /> Vardiya Ekle
                  </button>
                </form>
              </div>

              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
                <h3 className="font-display text-xl text-taam-charcoal">Pozisyon Yönetimi</h3>
                <div className="space-y-2 font-accent text-xs">
                  {data.positions.map((pos) => (
                    <div key={pos.id} className="p-3 rounded-xl bg-taam-off-white border border-taam-tile flex items-center justify-between">
                      <span className={pos.is_active ? 'font-semibold text-taam-charcoal' : 'line-through text-taam-gray'}>
                        {pos.name}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void adminStaffFetch('/api/staff/admin?action=positions', {
                            method: 'POST',
                            body: { id: pos.id, name: pos.name, is_active: !pos.is_active },
                          }).then(() => loadOverview(month))
                        }
                        className="text-xs text-taam-blue hover:underline"
                      >
                        {pos.is_active ? 'Pasife Al' : 'Aktifleştir'}
                      </button>
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddPosition} className="flex gap-2 pt-2 border-t border-taam-tile">
                  <input
                    type="text"
                    value={newPosName}
                    onChange={(e) => setNewPosName(e.target.value)}
                    placeholder="Yeni pozisyon adı (örn. Komi)"
                    className="flex-1 px-3 py-2 rounded-xl border border-taam-tile font-accent text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-taam-blue text-white font-accent text-xs font-semibold"
                  >
                    Ekle
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ─── 4. AYARLAR, KVKK & KİOSK OTURUMLARI ─── */}
          {subTab === 'settings' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Sistem Ayarları */}
                <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4 font-accent text-xs">
                  <h3 className="font-display text-xl text-taam-charcoal">Genel Ayarlar</h3>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-taam-off-white">
                    <span>Kiosk ekranında soyadını kısalt (örn. Ahmet Y.)</span>
                    <input
                      type="checkbox"
                      checked={data.settings.kiosk_mask_surname === 'true'}
                      onChange={(e) =>
                        void handleSaveSettings({ kiosk_mask_surname: e.target.checked ? 'true' : 'false' })
                      }
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-taam-off-white">
                    <span>İşyeri Konum Doğrulama (Geofence — varsayılan kapalı)</span>
                    <input
                      type="checkbox"
                      checked={data.settings.geofence_enabled === 'true'}
                      onChange={(e) =>
                        void handleSaveSettings({ geofence_enabled: e.target.checked ? 'true' : 'false' })
                      }
                    />
                  </label>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-taam-off-white">
                    <span>Varsayılan Haftalık Mesai Hedefi (Saat)</span>
                    <input
                      type="number"
                      defaultValue={data.settings.weekly_target_hours || '48'}
                      onBlur={(e) => void handleSaveSettings({ weekly_target_hours: e.target.value })}
                      className="w-20 px-2 py-1 rounded-lg border border-taam-tile bg-white text-right"
                    />
                  </div>
                </div>

                {/* Kiosk Oturumları */}
                <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3 font-accent text-xs">
                  <h3 className="font-display text-xl text-taam-charcoal">Kiosk Cihaz Oturumları</h3>
                  {data.kioskSessions.length === 0 ? (
                    <p className="text-taam-gray">Henüz kiosk oturumu yok.</p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {data.kioskSessions.map((ks) => (
                        <div key={ks.id} className="p-3 rounded-xl bg-taam-off-white border border-taam-tile flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-taam-charcoal">{ks.device_label}</div>
                            <div className="text-[11px] text-taam-gray">
                              Son görülme: {ks.last_seen_at.slice(0, 16).replace('T', ' ')} UTC
                            </div>
                          </div>
                          {ks.revoked_at ? (
                            <span className="text-[11px] text-gray-500">İptal edildi</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleRevokeKiosk(ks.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white font-semibold inline-flex items-center gap-1"
                            >
                              <ShieldOff size={12} /> Sonlandır
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* KVKK & Sözleşme Sürümleme */}
              <form
                onSubmit={handlePublishConsent}
                className="bg-white rounded-2xl border border-taam-tile p-5 space-y-3 font-accent text-xs"
              >
                <div className="flex items-center gap-2 text-taam-blue">
                  <FileText size={18} />
                  <h3 className="font-display text-xl text-taam-charcoal">
                    KVKK Aydınlatma &amp; Sözleşme Sürüm Yönetimi
                  </h3>
                </div>
                <p className="text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  Not: Başlangıç metinleri yer tutucu taslaktır; canlıya geçmeden hukuki danışmanınızdan onay alınız. Yeni sürüm yayınladığınızda personelden bir sonraki girişte yeniden onay istenir.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                    <option value="personel_sozlesme">Personel Takip Sözleşmesi</option>
                  </select>
                  <input
                    type="text"
                    value={consentForm.version}
                    onChange={(e) => setConsentForm((p) => ({ ...p, version: e.target.value }))}
                    placeholder="Yeni Sürüm (örn. 1.1)"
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
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-taam-blue text-white font-semibold"
                >
                  Yeni Sürümü Yayınla
                </button>
              </form>

              {/* Son Denetim Kayıtları */}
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

          {/* ═══ ALT SEKME: ŞİFT OLUŞTURUCU ═══ */}
          {subTab === 'schedule' && (
            <AdminShiftScheduler
              employees={data.employees}
              shifts={data.shifts}
              onSaved={() => void loadOverview(month)}
              showToast={showToast}
            />
          )}
        </>
      )}
    </div>
  );
}

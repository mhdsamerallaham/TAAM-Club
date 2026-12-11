import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatMinutesAsHours } from './attendanceCalc';
import type {
  DailyAttendanceStatus,
  MonthlyAttendanceSummary,
  StaffEmployeePublic,
  StaffPosition,
} from './types';

export interface EmployeeAnalyticsItem extends StaffEmployeePublic {
  summary: MonthlyAttendanceSummary;
}

interface AdminStaffAnalyticsProps {
  employees: EmployeeAnalyticsItem[];
  positions: StaffPosition[];
  anonymousSummary: MonthlyAttendanceSummary | null;
  positionSummary: {
    positionName: string;
    employeeCount: number;
    totalWorkedMinutes: number;
    overtimeMinutes: number;
  }[];
  manualForm: {
    employeeId: string;
    type: 'in' | 'out';
    dateTimeLocal: string;
    reason: string;
  };
  setManualForm: React.Dispatch<
    React.SetStateAction<{
      employeeId: string;
      type: 'in' | 'out';
      dateTimeLocal: string;
      reason: string;
    }>
  >;
  onSubmitManual: (e: React.FormEvent) => void;
}

const STATUS_META: Record<DailyAttendanceStatus, { label: string; cls: string }> = {
  worked: { label: 'Çalıştı', cls: 'bg-emerald-100 text-emerald-800' },
  leave: { label: 'İzinli', cls: 'bg-sky-100 text-sky-800' },
  pending: { label: 'Henüz Giriş Yok', cls: 'bg-gray-100 text-gray-700' },
  missing_out: { label: 'Eksik Kayıt', cls: 'bg-red-100 text-red-800' },
  after_cutoff: { label: 'Kesim Sonrası Giriş', cls: 'bg-amber-100 text-amber-800' },
};

function getPerformanceMeta(summary: MonthlyAttendanceSummary) {
  if (summary.daysWorked === 0) {
    return {
      punctualityPct: null as number | null,
      avgDailyMin: 0,
      avgLateMin: 0,
      label: 'Kayıt Yok',
      badgeClass: 'bg-gray-100 text-gray-600 border-gray-200',
      barClass: 'bg-gray-300',
    };
  }
  const onTimeDays = Math.max(0, summary.daysWorked - summary.lateDays);
  const punctualityPct = Math.round((onTimeDays / summary.daysWorked) * 100);
  const avgDailyMin = Math.round(summary.totalWorkedMinutes / summary.daysWorked);
  const avgLateMin =
    summary.lateDays > 0 ? Math.round(summary.totalLateMinutes / summary.lateDays) : 0;

  if (punctualityPct >= 90 && summary.missingOutCount === 0) {
    return {
      punctualityPct,
      avgDailyMin,
      avgLateMin,
      label: 'Mükemmel',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      barClass: 'bg-emerald-500',
    };
  }
  if (punctualityPct >= 75 && summary.missingOutCount <= 1) {
    return {
      punctualityPct,
      avgDailyMin,
      avgLateMin,
      label: 'İyi',
      badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
      barClass: 'bg-taam-blue',
    };
  }
  return {
    punctualityPct,
    avgDailyMin,
    avgLateMin,
    label: 'Takip Gerekli',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    barClass: 'bg-amber-500',
  };
}

export default function AdminStaffAnalytics({
  employees,
  positions,
  anonymousSummary,
  positionSummary,
  manualForm,
  setManualForm,
  onSubmitManual,
}: AdminStaffAnalyticsProps) {
  const [expandedEmpId, setExpandedEmpId] = useState<string | null>(null);
  const [selectedEmpId, setSelectedEmpId] = useState('all');
  const [selectedPosId, setSelectedPosId] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | DailyAttendanceStatus>('all');
  const [sortBy, setSortBy] = useState<'worked' | 'overtime' | 'late' | 'leave'>('worked');

  const totals = useMemo(() => {
    let totalWorked = 0;
    let totalOvertime = 0;
    let totalDays = 0;
    let totalLeaveDays = 0;
    let totalLateDays = 0;
    let totalLateMin = 0;
    let totalMissingOut = 0;
    let activeCount = 0;

    for (const e of employees) {
      if (e.status === 'active') activeCount += 1;
      totalWorked += e.summary.totalWorkedMinutes;
      totalOvertime += e.summary.overtimeMinutes;
      totalDays += e.summary.daysWorked;
      totalLeaveDays += e.summary.leaveDays;
      totalLateDays += e.summary.lateDays;
      totalLateMin += e.summary.totalLateMinutes;
      totalMissingOut += e.summary.missingOutCount;
    }

    const avgPunctuality =
      totalDays > 0 ? Math.round(((totalDays - totalLateDays) / totalDays) * 100) : 100;

    return {
      activeCount,
      totalWorked,
      totalOvertime,
      totalDays,
      totalLeaveDays,
      totalLateDays,
      totalLateMin,
      totalMissingOut,
      avgPunctuality,
    };
  }, [employees]);

  const sortedEmployees = useMemo(() => {
    const list = [...employees];
    list.sort((a, b) => {
      if (sortBy === 'overtime') return b.summary.overtimeMinutes - a.summary.overtimeMinutes;
      if (sortBy === 'late') return b.summary.totalLateMinutes - a.summary.totalLateMinutes;
      if (sortBy === 'leave') return b.summary.leaveDays - a.summary.leaveDays;
      return b.summary.totalWorkedMinutes - a.summary.totalWorkedMinutes;
    });
    return list;
  }, [employees, sortBy]);

  return (
    <div className="space-y-5">
      {/* 1. Genel İşletme KPI Kartları */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-accent">
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="flex items-center justify-between text-xs text-taam-gray">
            <span>Toplam Net Çalışma</span>
            <Clock size={15} className="text-taam-blue" />
          </div>
          <div className="font-display text-2xl sm:text-3xl text-taam-charcoal mt-1">
            {formatMinutesAsHours(totals.totalWorked)}
          </div>
          <div className="text-[11px] text-taam-gray mt-1">
            {totals.activeCount} aktif · {totals.totalDays} çalışma · {totals.totalLeaveDays} izinli gün
          </div>
        </div>

        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
          <div className="flex items-center justify-between text-xs text-emerald-800 font-semibold">
            <span>Toplam Ekstra Mesai</span>
            <TrendingUp size={15} className="text-emerald-700" />
          </div>
          <div className="font-display text-2xl sm:text-3xl text-emerald-700 mt-1">
            {formatMinutesAsHours(totals.totalOvertime)}
          </div>
          <div className="text-[11px] text-emerald-800/80 mt-1">Günlük 8 sa üstü toplam</div>
        </div>

        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="flex items-center justify-between text-xs text-taam-gray">
            <span>Genel Dakiklik</span>
            <Award size={15} className="text-taam-blue" />
          </div>
          <div className="font-display text-2xl sm:text-3xl text-taam-blue mt-1">
            %{totals.avgPunctuality}
          </div>
          <div className="w-full h-1.5 bg-taam-off-white rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-taam-blue rounded-full"
              style={{ width: `${totals.avgPunctuality}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="flex items-center justify-between text-xs text-taam-gray">
            <span>Geç Kalma &amp; Eksik</span>
            <AlertTriangle size={15} className="text-amber-600" />
          </div>
          <div className="font-display text-2xl sm:text-3xl text-amber-700 mt-1">
            {totals.totalLateDays} gün
          </div>
          <div className="text-[11px] text-taam-gray mt-1">
            {totals.totalLateMin} dk geç ·{' '}
            <strong className={totals.totalMissingOut > 0 ? 'text-red-600' : ''}>
              {totals.totalMissingOut} eksik kayıt
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Pozisyona Göre Dağılım */}
      {positionSummary.length > 0 && (
        <div className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3">
          <div className="flex items-center gap-2 text-taam-charcoal">
            <Users size={16} className="text-taam-blue" />
            <h3 className="font-display text-base sm:text-lg">Pozisyona Göre Mesai Dağılımı</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {positionSummary.map((ps) => (
              <div
                key={ps.positionName}
                className="rounded-xl bg-taam-off-white border border-taam-tile/70 p-3 font-accent"
              >
                <div className="flex items-center justify-between text-xs text-taam-gray">
                  <span className="font-semibold text-taam-charcoal">{ps.positionName}</span>
                  <span>{ps.employeeCount} kişi</span>
                </div>
                <div className="font-display text-xl text-taam-blue mt-1">
                  {formatMinutesAsHours(ps.totalWorkedMinutes)}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  Ekstra Mesai: {formatMinutesAsHours(ps.overtimeMinutes)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Aylık Personel Özet & Performans Kartları */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg sm:text-xl text-taam-charcoal">
            Aylık Personel Özeti &amp; Performans
          </h3>
          <div className="flex items-center gap-2 font-accent text-xs">
            <span className="text-taam-gray">Sırala:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'worked' | 'overtime' | 'late' | 'leave')}
              className="px-3 py-1.5 rounded-xl border border-taam-tile bg-white text-taam-charcoal font-semibold"
            >
              <option value="worked">En Çok Çalışan</option>
              <option value="overtime">En Çok Ekstra Mesai</option>
              <option value="late">En Çok Geç Kalan</option>
              <option value="leave">En Çok İzinli Gün</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {sortedEmployees.map((emp) => {
            const perf = getPerformanceMeta(emp.summary);
            const isExpanded = expandedEmpId === emp.id;
            return (
              <div
                key={emp.id}
                className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3 font-accent"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-taam-blue/10 text-taam-blue font-mono text-[11px] font-bold">
                        {emp.personel_no || '—'}
                      </span>
                      <span className="font-bold text-sm sm:text-base text-taam-charcoal truncate">
                        {emp.full_name}
                      </span>
                    </div>
                    <div className="text-xs text-taam-gray mt-0.5">
                      {emp.position_name || 'Pozisyon atanmamış'} ·{' '}
                      <strong>{emp.summary.daysWorked} gün</strong> çalıştı ·{' '}
                      <strong className="text-sky-700">{emp.summary.leaveDays} gün izinli</strong>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${perf.badgeClass}`}
                  >
                    {perf.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-taam-off-white">
                    <div className="text-[11px] text-taam-gray">Net Saat</div>
                    <div className="font-bold text-xs sm:text-sm text-taam-charcoal mt-0.5">
                      {formatMinutesAsHours(emp.summary.totalWorkedMinutes)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/70">
                    <div className="text-[11px] text-emerald-800">Ekstra Mesai</div>
                    <div className="font-bold text-xs sm:text-sm text-emerald-700 mt-0.5">
                      {formatMinutesAsHours(emp.summary.overtimeMinutes)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200/70">
                    <div className="text-[11px] text-sky-800">İzinli Gün</div>
                    <div className="font-bold text-xs sm:text-sm text-sky-700 mt-0.5">
                      {emp.summary.leaveDays} gün
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-taam-off-white">
                    <div className="text-[11px] text-taam-gray">Geç Kalma</div>
                    <div
                      className={`font-bold text-xs sm:text-sm mt-0.5 ${
                        emp.summary.lateDays > 0 ? 'text-amber-700' : 'text-emerald-700'
                      }`}
                    >
                      {emp.summary.lateDays > 0
                        ? `${emp.summary.lateDays}g (${emp.summary.totalLateMinutes}dk)`
                        : 'Yok'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-taam-tile/60 text-xs">
                  <div className="text-taam-gray space-x-2">
                    <span>
                      Eksik Süre:{' '}
                      <strong className="text-taam-charcoal">
                        {formatMinutesAsHours(emp.summary.missingMinutes)}
                      </strong>
                    </span>
                    {emp.summary.missingOutCount > 0 && (
                      <span className="text-red-600 font-semibold">
                        · {emp.summary.missingOutCount} eksik kayıt
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setExpandedEmpId(isExpanded ? null : emp.id)}
                    className="inline-flex items-center gap-1 text-taam-blue font-semibold hover:underline py-1"
                  >
                    {isExpanded ? (
                      <>
                        Gizle <ChevronUp size={14} />
                      </>
                    ) : (
                      <>
                        Haftalık &amp; Günlük <ChevronDown size={14} />
                      </>
                    )}
                  </button>
                </div>

                {isExpanded && (
                  <div className="pt-2 space-y-3 border-t border-taam-tile">
                    {emp.summary.weeklySummaries.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-taam-gray">
                          Haftalık Özet
                        </div>
                        {emp.summary.weeklySummaries.map((w) => (
                          <div
                            key={w.weekStartDate}
                            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-taam-off-white text-xs"
                          >
                            <span className="font-semibold text-taam-charcoal">
                              {w.weekStartDate.slice(5)} – {w.weekEndDate.slice(5)}
                            </span>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span>
                                Net: <strong>{formatMinutesAsHours(w.workedMinutes)}</strong>
                              </span>
                              <span className="text-emerald-700 font-semibold">
                                +{formatMinutesAsHours(w.overtimeMinutes)}
                              </span>
                              <span className="text-sky-700">{w.leaveDays} izin</span>
                              {w.lateDays > 0 && (
                                <span className="text-amber-700">
                                  {w.lateDays}g geç ({w.totalLateMinutes}dk)
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {anonymousSummary && (
          <div className="bg-gray-50 rounded-2xl border border-taam-tile p-4 font-accent text-xs flex flex-wrap items-center justify-between gap-2 text-taam-gray italic">
            <span>Silinmiş / Anonimleştirilmiş Personel Kayıtları</span>
            <span>
              Net: <strong>{formatMinutesAsHours(anonymousSummary.totalWorkedMinutes)}</strong> ·
              Ekstra: <strong>{formatMinutesAsHours(anonymousSummary.overtimeMinutes)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* 4. Manuel Mesai Düzeltme / Ekleme */}
      <form
        onSubmit={onSubmitManual}
        className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-3"
      >
        <h3 className="font-display text-lg text-taam-charcoal">
          Manuel Giriş / Çıkış Ekleme (Denetim Kayıtlı)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-accent text-xs sm:text-sm">
          <select
            value={manualForm.employeeId}
            onChange={(e) => setManualForm((p) => ({ ...p, employeeId: e.target.value }))}
            className="px-3 py-2.5 rounded-xl border border-taam-tile bg-white"
            required
          >
            <option value="">Personel seçin</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.personel_no ? `${e.personel_no} — ` : ''}
                {e.full_name}
              </option>
            ))}
          </select>
          <select
            value={manualForm.type}
            onChange={(e) => setManualForm((p) => ({ ...p, type: e.target.value as 'in' | 'out' }))}
            className="px-3 py-2.5 rounded-xl border border-taam-tile bg-white"
          >
            <option value="in">Giriş (IN)</option>
            <option value="out">Çıkış (OUT)</option>
          </select>
          <input
            type="datetime-local"
            value={manualForm.dateTimeLocal}
            onChange={(e) => setManualForm((p) => ({ ...p, dateTimeLocal: e.target.value }))}
            className="px-3 py-2.5 rounded-xl border border-taam-tile"
            required
          />
          <input
            type="text"
            value={manualForm.reason}
            onChange={(e) => setManualForm((p) => ({ ...p, reason: e.target.value }))}
            placeholder="Düzeltme nedeni (zorunlu)"
            className="px-3 py-2.5 rounded-xl border border-taam-tile"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-taam-blue text-white font-accent text-xs sm:text-sm font-semibold"
        >
          Manuel Kayıt Ekle
        </button>
      </form>

      {/* 5. Gün Bazında Detaylı Tablo (Filtreli) */}
      <div className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-taam-blue">
            <Calendar size={18} />
            <h3 className="font-display text-lg text-taam-charcoal">Gün Bazında Detay</h3>
          </div>
          <div className="flex flex-wrap gap-2 font-accent text-xs">
            <select
              value={selectedEmpId}
              onChange={(e) => setSelectedEmpId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
            >
              <option value="all">Tüm Personel</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.personel_no ? `${e.personel_no} — ` : ''}
                  {e.full_name}
                </option>
              ))}
            </select>
            <select
              value={selectedPosId}
              onChange={(e) => setSelectedPosId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
            >
              <option value="all">Tüm Pozisyonlar</option>
              {positions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as 'all' | DailyAttendanceStatus)}
              className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
            >
              <option value="all">Tüm Durumlar</option>
              <option value="worked">Çalıştı</option>
              <option value="leave">İzinli</option>
              <option value="missing_out">Eksik Kayıt</option>
              <option value="after_cutoff">Kesim Sonrası Giriş</option>
              <option value="pending">Henüz Giriş Yok</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-accent text-xs min-w-[820px]">
            <thead className="bg-taam-off-white text-taam-gray border-b border-taam-tile">
              <tr>
                <th className="p-2.5">Personel</th>
                <th className="p-2.5">Pozisyon</th>
                <th className="p-2.5">Tarih</th>
                <th className="p-2.5">Gerçek Giriş</th>
                <th className="p-2.5">Sayılan Giriş</th>
                <th className="p-2.5">Geç (dk)</th>
                <th className="p-2.5">Çıkış</th>
                <th className="p-2.5">Net Süre</th>
                <th className="p-2.5">Ekstra</th>
                <th className="p-2.5">Eksik</th>
                <th className="p-2.5">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-taam-tile">
              {employees
                .filter((e) => selectedEmpId === 'all' || e.id === selectedEmpId)
                .filter((e) => selectedPosId === 'all' || (e.position_id || '') === selectedPosId)
                .flatMap((e) =>
                  e.summary.dailyRows
                    .filter((r) => selectedStatus === 'all' || r.status === selectedStatus)
                    .map((r) => {
                      const meta = STATUS_META[r.status] ?? STATUS_META.worked;
                      return (
                        <tr key={`${e.id}:${r.dateIstanbul}`}>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className="font-bold text-taam-blue mr-1.5">{e.personel_no || '—'}</span>
                            <span className="font-semibold text-taam-charcoal">{e.full_name}</span>
                          </td>
                          <td className="p-2.5 text-taam-gray">{e.position_name || '—'}</td>
                          <td className="p-2.5 font-semibold whitespace-nowrap">{r.dateIstanbul}</td>
                          <td className="p-2.5">{r.firstInTime ?? '—'}</td>
                          <td className="p-2.5 font-bold text-taam-blue">{r.countedSlot ?? '—'}</td>
                          <td className="p-2.5 text-amber-700 font-semibold">
                            {r.lateMinutes > 0 ? `${r.lateMinutes} dk` : '—'}
                          </td>
                          <td className="p-2.5">{r.lastOutTime ?? '—'}</td>
                          <td className="p-2.5 font-bold">
                            {r.workedMinutes > 0 ? formatMinutesAsHours(r.workedMinutes) : '—'}
                          </td>
                          <td className="p-2.5 text-emerald-700 font-semibold">
                            {r.overtimeMinutes > 0 ? formatMinutesAsHours(r.overtimeMinutes) : '—'}
                          </td>
                          <td className="p-2.5 text-taam-gray">
                            {r.missingMinutes > 0 ? formatMinutesAsHours(r.missingMinutes) : '—'}
                          </td>
                          <td className="p-2.5 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${meta.cls}`}>
                              {meta.label}
                            </span>
                          </td>
                        </tr>
                      );
                    }),
                )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

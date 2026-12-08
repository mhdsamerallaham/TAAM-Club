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
import type { MonthlyAttendanceSummary, StaffEmployeePublic } from './types';

export interface EmployeeAnalyticsItem extends StaffEmployeePublic {
  summary: MonthlyAttendanceSummary;
}

interface AdminStaffAnalyticsProps {
  employees: EmployeeAnalyticsItem[];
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
  anonymousSummary,
  positionSummary,
  manualForm,
  setManualForm,
  onSubmitManual,
}: AdminStaffAnalyticsProps) {
  const [expandedEmpId, setExpandedEmpId] = useState<string | null>(null);
  const [selectedEmpId, setSelectedEmpId] = useState('all');
  const [sortBy, setSortBy] = useState<'worked' | 'overtime' | 'late' | 'punctuality'>('worked');

  // İşletme geneli KPI özeti
  const totals = useMemo(() => {
    let totalWorked = 0;
    let totalOvertime = 0;
    let totalDays = 0;
    let totalLateDays = 0;
    let totalLateMin = 0;
    let totalMissingOut = 0;
    let activeCount = 0;

    for (const e of employees) {
      if (e.status === 'active') activeCount += 1;
      totalWorked += e.summary.totalWorkedMinutes;
      totalOvertime += e.summary.overtimeMinutes;
      totalDays += e.summary.daysWorked;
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
      if (sortBy === 'punctuality') {
        const pa = getPerformanceMeta(a.summary).punctualityPct ?? -1;
        const pb = getPerformanceMeta(b.summary).punctualityPct ?? -1;
        return pb - pa;
      }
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
            <span>Toplam Çalışma</span>
            <Clock size={15} className="text-taam-blue" />
          </div>
          <div className="font-display text-2xl sm:text-3xl text-taam-charcoal mt-1">
            {formatMinutesAsHours(totals.totalWorked)}
          </div>
          <div className="text-[11px] text-taam-gray mt-1">
            {totals.activeCount} aktif personel · {totals.totalDays} iş günü
          </div>
        </div>

        <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
          <div className="flex items-center justify-between text-xs text-emerald-800 font-semibold">
            <span>Toplam Fazla Mesai</span>
            <TrendingUp size={15} className="text-emerald-700" />
          </div>
          <div className="font-display text-2xl sm:text-3xl text-emerald-700 mt-1">
            {formatMinutesAsHours(totals.totalOvertime)}
          </div>
          <div className="text-[11px] text-emerald-800/80 mt-1">Haftalık 48 sa üstü toplam</div>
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
              {totals.totalMissingOut} eksik çıkış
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
                  Fazla Mesai: {formatMinutesAsHours(ps.overtimeMinutes)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Personel Bazlı Performans & Detay Kartları */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg sm:text-xl text-taam-charcoal">
            Personel Performans &amp; Devamlılık Analizi
          </h3>
          <div className="flex items-center gap-2 font-accent text-xs">
            <span className="text-taam-gray">Sırala:</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'worked' | 'overtime' | 'late' | 'punctuality')
              }
              className="px-3 py-1.5 rounded-xl border border-taam-tile bg-white text-taam-charcoal font-semibold"
            >
              <option value="worked">En Çok Çalışan</option>
              <option value="overtime">En Çok Fazla Mesai</option>
              <option value="punctuality">En Dakik (%)</option>
              <option value="late">En Çok Geç Kalan</option>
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
                {/* Başlık: İsim, Sicil, Pozisyon & Performans Rozeti */}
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
                      <strong>{emp.summary.daysWorked} gün</strong> çalıştı
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${perf.badgeClass}`}
                  >
                    {perf.label}
                  </span>
                </div>

                {/* Dakiklik İlerleme Çubuğu */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-taam-gray">Zamanında Gelme (Dakiklik)</span>
                    <strong className="text-taam-charcoal">
                      {perf.punctualityPct !== null ? `%${perf.punctualityPct}` : '—'}
                    </strong>
                  </div>
                  <div className="w-full h-2 bg-taam-off-white rounded-full overflow-hidden border border-taam-tile/60">
                    <div
                      className={`h-full rounded-full transition-all ${perf.barClass}`}
                      style={{ width: `${perf.punctualityPct ?? 0}%` }}
                    />
                  </div>
                </div>

                {/* 4'lü Metrik Izgarası */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2.5 rounded-xl bg-taam-off-white">
                    <div className="text-[11px] text-taam-gray">Toplam</div>
                    <div className="font-bold text-xs sm:text-sm text-taam-charcoal mt-0.5">
                      {formatMinutesAsHours(emp.summary.totalWorkedMinutes)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/70">
                    <div className="text-[11px] text-emerald-800">Fazla Mesai</div>
                    <div className="font-bold text-xs sm:text-sm text-emerald-700 mt-0.5">
                      {formatMinutesAsHours(emp.summary.overtimeMinutes)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-taam-off-white">
                    <div className="text-[11px] text-taam-gray">Günlük Ort.</div>
                    <div className="font-bold text-xs sm:text-sm text-taam-charcoal mt-0.5">
                      {perf.avgDailyMin > 0 ? formatMinutesAsHours(perf.avgDailyMin) : '—'}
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

                {/* Ek Bilgi Satırı + Detay Aç/Kapat */}
                <div className="flex items-center justify-between pt-1 border-t border-taam-tile/60 text-xs">
                  <div className="text-taam-gray space-x-2">
                    <span>
                      Normal: <strong className="text-taam-charcoal">{formatMinutesAsHours(emp.summary.regularMinutes)}</strong>
                    </span>
                    {perf.avgLateMin > 0 && <span>· Ort. geç: {perf.avgLateMin} dk</span>}
                    {emp.summary.missingOutCount > 0 && (
                      <span className="text-red-600 font-semibold">
                        · {emp.summary.missingOutCount} eksik çıkış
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

                {/* Genişletilmiş Haftalık + Günlük Kırılım */}
                {isExpanded && (
                  <div className="pt-2 space-y-3 border-t border-taam-tile">
                    {emp.summary.weeklySummaries.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-taam-gray">
                          Haftalık Kırılım
                        </div>
                        <div className="space-y-1.5">
                          {emp.summary.weeklySummaries.map((w) => (
                            <div
                              key={w.weekStartDate}
                              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-taam-off-white text-xs"
                            >
                              <span className="font-semibold text-taam-charcoal">
                                {w.weekStartDate.slice(5)} – {w.weekEndDate.slice(5)}
                              </span>
                              <div className="flex items-center gap-3">
                                <span>
                                  Toplam: <strong>{formatMinutesAsHours(w.workedMinutes)}</strong>
                                </span>
                                <span className="text-emerald-700 font-semibold">
                                  +{formatMinutesAsHours(w.overtimeMinutes)}
                                </span>
                                {w.lateDays > 0 && (
                                  <span className="text-amber-700">
                                    {w.lateDays}g geç ({w.totalLateMinutes}dk)
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-taam-gray">
                        Günlük Giriş-Çıkış Kayıtları
                      </div>
                      {emp.summary.dailyRows.length === 0 ? (
                        <div className="text-xs text-taam-gray py-2">Bu ay kayıt yok.</div>
                      ) : (
                        <div className="max-h-56 overflow-y-auto divide-y divide-taam-tile/60 rounded-xl border border-taam-tile/60">
                          {emp.summary.dailyRows.map((row) => (
                            <div
                              key={row.dateIstanbul}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-xs bg-white"
                            >
                              <div>
                                <div className="font-semibold text-taam-charcoal">{row.dateIstanbul}</div>
                                <div className="text-taam-gray">
                                  {row.firstInTime ?? '—'} → {row.lastOutTime ?? 'Çıkış yok'}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-bold text-taam-charcoal">
                                  {formatMinutesAsHours(row.workedMinutes)}
                                </div>
                                {row.lateMinutes > 0 && (
                                  <div className="text-amber-700 text-[11px]">+{row.lateMinutes} dk geç</div>
                                )}
                                {row.isMissingOut && (
                                  <div className="text-red-600 text-[11px]">Eksik çıkış</div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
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
              Toplam: <strong>{formatMinutesAsHours(anonymousSummary.totalWorkedMinutes)}</strong> ·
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

      {/* 5. Tüm Personel Gün Bazında Detay */}
      <div className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-taam-blue">
            <Calendar size={18} />
            <h3 className="font-display text-lg text-taam-charcoal">Gün Bazında Tüm Kayıtlar</h3>
          </div>
          <select
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-taam-tile font-accent text-xs sm:text-sm bg-white"
          >
            <option value="all">Tüm Personel</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.personel_no ? `${e.personel_no} — ` : ''}
                {e.full_name}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-accent text-xs min-w-[640px]">
            <thead className="bg-taam-off-white text-taam-gray border-b border-taam-tile">
              <tr>
                <th className="p-2.5">Personel</th>
                <th className="p-2.5">Pozisyon</th>
                <th className="p-2.5">Tarih</th>
                <th className="p-2.5">Giriş</th>
                <th className="p-2.5">Çıkış</th>
                <th className="p-2.5">Çalışma</th>
                <th className="p-2.5">Geç Kalma</th>
                <th className="p-2.5">Durum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-taam-tile">
              {employees
                .filter((e) => selectedEmpId === 'all' || e.id === selectedEmpId)
                .flatMap((e) =>
                  e.summary.dailyRows.map((r) => (
                    <tr key={`${e.id}:${r.dateIstanbul}`}>
                      <td className="p-2.5">
                        <span className="font-bold text-taam-blue mr-1.5">{e.personel_no || '—'}</span>
                        <span className="font-semibold text-taam-charcoal">{e.full_name}</span>
                      </td>
                      <td className="p-2.5 text-taam-gray">{e.position_name || '—'}</td>
                      <td className="p-2.5 font-semibold">{r.dateIstanbul}</td>
                      <td className="p-2.5">{r.firstInTime ?? '—'}</td>
                      <td className="p-2.5">{r.lastOutTime ?? '—'}</td>
                      <td className="p-2.5 font-bold">{formatMinutesAsHours(r.workedMinutes)}</td>
                      <td className="p-2.5 text-amber-700">
                        {r.lateMinutes > 0 ? `${r.lateMinutes} dk` : '—'}
                      </td>
                      <td className="p-2.5">
                        {r.isMissingOut ? (
                          <span className="text-red-600 font-semibold">Eksik çıkış</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">Tamamlandı</span>
                        )}
                      </td>
                    </tr>
                  )),
                )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

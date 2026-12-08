import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  History,
  Save,
} from 'lucide-react';
import { adminStaffFetch, downloadWeeklyScheduleExcel, getCachedAdminStaff } from './api';
import { addDays, getMondayOfWeek, toIstanbulParts } from './attendanceCalc';
import type { StaffEmployeePublic, StaffShift } from './types';

interface WeeklyScheduleEntryDto {
  id: string;
  week_start_date: string;
  employee_id: string;
  work_date: string;
  shift_id: string | null;
  is_off_day: boolean;
  note: string | null;
}

interface WeeklyScheduleResponse {
  weekStart: string;
  weekEnd: string;
  days: string[];
  entries: WeeklyScheduleEntryDto[];
  savedWeeks: string[];
}

interface AdminShiftSchedulerProps {
  employees: StaffEmployeePublic[];
  shifts: StaffShift[];
  onSaved: () => void;
  showToast: (msg: string) => void;
}

const DAY_LABELS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const OFF_VALUE = '__OFF__';

function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}.${m}`;
}

function formatWeekRangeLabel(weekStart: string): string {
  const weekEnd = addDays(weekStart, 6);
  const [y1, m1, d1] = weekStart.split('-');
  const [y2, m2, d2] = weekEnd.split('-');
  if (y1 === y2) {
    return `${d1}.${m1} – ${d2}.${m2}.${y2}`;
  }
  return `${d1}.${m1}.${y1} – ${d2}.${m2}.${y2}`;
}

function formatShiftOptionLabel(shift: StaffShift): string {
  if (!shift.start_time) return shift.name;
  const st = shift.start_time.slice(0, 5);
  const et = shift.end_time ? shift.end_time.slice(0, 5) : '';
  return et ? `${shift.name} (${st}-${et})` : `${shift.name} (${st})`;
}

function getCellColorClass(value: string, shiftMap: Map<string, StaffShift>): string {
  if (value === OFF_VALUE) {
    return 'bg-rose-50 text-rose-700 border-rose-200 font-semibold';
  }
  const shift = shiftMap.get(value);
  if (!shift || !shift.start_time) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200';
  }
  const hour = Number(shift.start_time.slice(0, 2));
  if (hour < 12) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  return 'bg-indigo-50 text-indigo-800 border-indigo-200';
}

function buildInitialGrid(
  activeEmployees: StaffEmployeePublic[],
  days: string[],
  entries: WeeklyScheduleEntryDto[],
  defaultShiftId: string,
): Record<string, string> {
  const entryMap = new Map<string, WeeklyScheduleEntryDto>();
  for (const e of entries) {
    entryMap.set(`${e.employee_id}_${e.work_date}`, e);
  }

  const nextGrid: Record<string, string> = {};
  for (const emp of activeEmployees) {
    const empFallbackShift = emp.shift_id || defaultShiftId;
    for (const day of days) {
      const key = `${emp.id}_${day}`;
      const saved = entryMap.get(key);
      if (saved) {
        nextGrid[key] = saved.is_off_day ? OFF_VALUE : saved.shift_id || empFallbackShift;
      } else {
        // Varsayılan: personelin kendi vardiyası (weekly_off_day eşleşiyorsa İZİNLİ)
        const dow = new Date(`${day}T12:00:00Z`).getUTCDay();
        const empOffDay = emp.shift?.weekly_off_day ?? -1;
        nextGrid[key] = empOffDay === dow ? OFF_VALUE : empFallbackShift;
      }
    }
  }
  return nextGrid;
}

export default function AdminShiftScheduler({
  employees,
  shifts,
  onSaved,
  showToast,
}: AdminShiftSchedulerProps) {
  const todayIstanbul = toIstanbulParts(new Date()).dateStr;
  const thisWeekMonday = getMondayOfWeek(todayIstanbul);
  const nextWeekMonday = addDays(thisWeekMonday, 7);

  // Varsayılan olarak gelecek hafta açılır (Cumartesi günleri sonraki haftayı planlamak için)
  const [weekStart, setWeekStart] = useState<string>(nextWeekMonday);
  const [loadedWeek, setLoadedWeek] = useState<string | null>(null);
  const [savedWeeks, setSavedWeeks] = useState<string[]>([]);
  const [isWeekSavedInDb, setIsWeekSavedInDb] = useState(false);
  const [grid, setGrid] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'active'),
    [employees],
  );

  const shiftMap = useMemo(() => new Map(shifts.map((s) => [s.id, s])), [shifts]);

  const defaultShiftId = useMemo(
    () => shifts.find((s) => s.is_default)?.id ?? shifts[0]?.id ?? '',
    [shifts],
  );

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart],
  );

  useEffect(() => {
    let active = true;
    const url = `/api/staff/admin?action=weekly-schedule&weekStart=${encodeURIComponent(weekStart)}`;
    const cached = getCachedAdminStaff<WeeklyScheduleResponse>(url);
    if (cached) {
      Promise.resolve().then(() => {
        if (!active) return;
        setError('');
        setSavedWeeks(cached.savedWeeks);
        setIsWeekSavedInDb(cached.entries.length > 0);
        setGrid(buildInitialGrid(activeEmployees, cached.days, cached.entries, defaultShiftId));
        setDirty(false);
        setLoadedWeek(weekStart);
      });
    }
    adminStaffFetch<WeeklyScheduleResponse>(url)
      .then((res) => {
        if (!active) return;
        setError('');
        setSavedWeeks(res.savedWeeks);
        setIsWeekSavedInDb(res.entries.length > 0);
        setGrid(buildInitialGrid(activeEmployees, res.days, res.entries, defaultShiftId));
        setDirty(false);
        setLoadedWeek(weekStart);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Haftalık şift verisi yüklenemedi.');
        setLoadedWeek(weekStart);
      });
    return () => {
      active = false;
    };
  }, [weekStart, activeEmployees, defaultShiftId]);

  const loading = loadedWeek !== weekStart;

  function handleCellChange(employeeId: string, workDate: string, value: string) {
    setGrid((prev) => ({ ...prev, [`${employeeId}_${workDate}`]: value }));
    setDirty(true);
  }

  function handleSetRowShift(employeeId: string, shiftValue: string) {
    setGrid((prev) => {
      const next = { ...prev };
      for (const day of days) {
        next[`${employeeId}_${day}`] = shiftValue;
      }
      return next;
    });
    setDirty(true);
  }

  async function saveCurrentWeek(): Promise<boolean> {
    if (activeEmployees.length === 0) return false;
    setSaving(true);
    setError('');
    try {
      const entries = activeEmployees.flatMap((emp) =>
        days.map((workDate) => {
          const val = grid[`${emp.id}_${workDate}`] || emp.shift_id || defaultShiftId;
          const isOffDay = val === OFF_VALUE;
          return {
            employeeId: emp.id,
            workDate,
            shiftId: isOffDay ? null : val || null,
            isOffDay,
          };
        }),
      );

      await adminStaffFetch('/api/staff/admin?action=save-weekly-schedule', {
        method: 'POST',
        body: { weekStart, entries },
      });

      setDirty(false);
      setIsWeekSavedInDb(true);
      setSavedWeeks((prev) =>
        Array.from(new Set([weekStart, ...prev])).sort((a, b) => b.localeCompare(a)),
      );
      showToast(`${formatWeekRangeLabel(weekStart)} haftalık şifti kaydedildi.`);
      onSaved();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Haftalık şift kaydedilemedi.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyPreviousWeek() {
    const prevMonday = addDays(weekStart, -7);
    setCopying(true);
    setError('');
    try {
      const res = await adminStaffFetch<WeeklyScheduleResponse>(
        `/api/staff/admin?action=weekly-schedule&weekStart=${encodeURIComponent(prevMonday)}`,
      );
      if (res.entries.length === 0) {
        setError(`Önceki hafta (${formatWeekRangeLabel(prevMonday)}) için kayıtlı şift bulunamadı.`);
        return;
      }

      const prevByEmpOffset = new Map<string, WeeklyScheduleEntryDto>();
      for (const entry of res.entries) {
        const offset = res.days.indexOf(entry.work_date);
        if (offset >= 0) {
          prevByEmpOffset.set(`${entry.employee_id}_${offset}`, entry);
        }
      }

      setGrid((prev) => {
        const next = { ...prev };
        for (const emp of activeEmployees) {
          days.forEach((day, offset) => {
            const matched = prevByEmpOffset.get(`${emp.id}_${offset}`);
            if (matched) {
              next[`${emp.id}_${day}`] = matched.is_off_day
                ? OFF_VALUE
                : matched.shift_id || emp.shift_id || defaultShiftId;
            }
          });
        }
        return next;
      });
      setDirty(true);
      showToast(
        `${formatWeekRangeLabel(prevMonday)} şifti kopyalandı. Kaydetmek için "Haftalık Şifti Kaydet" butonuna basın.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Önceki hafta kopyalanamadı.');
    } finally {
      setCopying(false);
    }
  }

  async function handleExportScheduleExcel() {
    setExporting(true);
    setError('');
    try {
      // Ekranda kaydedilmemiş değişiklik varsa önce kaydet ki Excel ekrandakiyle birebir eşleşsin
      if (dirty || !isWeekSavedInDb) {
        const ok = await saveCurrentWeek();
        if (!ok) return;
      }
      await downloadWeeklyScheduleExcel(weekStart);
      showToast(`Haftalık şift Excel indirildi (taam-sift-${weekStart}.xlsx).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şift Excel indirilemedi.');
    } finally {
      setExporting(false);
    }
  }

  // Her gün için özet (kaç kişi çalışıyor, kaç kişi izinli)
  const dayStats = useMemo(() => {
    return days.map((day) => {
      let working = 0;
      let off = 0;
      for (const emp of activeEmployees) {
        const val = grid[`${emp.id}_${day}`];
        if (val === OFF_VALUE) off += 1;
        else working += 1;
      }
      return { day, working, off };
    });
  }, [days, activeEmployees, grid]);

  return (
    <div className="space-y-4">
      {/* Üst Bilgi & Hafta Seçici */}
      <div className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg text-taam-charcoal flex items-center gap-2">
              <CalendarDays size={18} className="text-taam-blue" />
              Haftalık Şift Oluşturucu
            </h3>
            <p className="font-accent text-xs text-taam-gray">
              Her Cumartesi bir sonraki haftanın vardiyalarını belirleyin. Geç kalma ve mesai hesaplamaları seçilen günlük vardiyaya göre otomatik yapılır.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-accent text-xs">
            <button
              type="button"
              onClick={() => void handleCopyPreviousWeek()}
              disabled={copying || loading}
              className="px-3 py-2 rounded-xl border border-taam-tile bg-taam-cream/60 text-taam-charcoal hover:bg-taam-cream font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Copy size={14} /> {copying ? 'Kopyalanıyor...' : 'Önceki Haftadan Kopyala'}
            </button>
            <button
              type="button"
              onClick={() => void saveCurrentWeek()}
              disabled={saving || loading || activeEmployees.length === 0}
              className="px-3.5 py-2 rounded-xl bg-taam-blue text-white hover:bg-taam-blue-dark font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Save size={14} /> {saving ? 'Kaydediliyor...' : 'Haftalık Şifti Kaydet'}
            </button>
            <button
              type="button"
              onClick={() => void handleExportScheduleExcel()}
              disabled={exporting || loading || activeEmployees.length === 0}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-500 font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download size={14} /> {exporting ? 'Hazırlanıyor...' : 'Şift Excel (.xlsx)'}
            </button>
          </div>
        </div>

        {/* Hafta Gezinme & Kayıtlı Geçmiş Haftalar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-taam-tile/70 font-accent text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWeekStart(addDays(weekStart, -7))}
              className="p-2 rounded-xl border border-taam-tile bg-white hover:bg-taam-cream text-taam-charcoal"
              aria-label="Önceki Hafta"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(thisWeekMonday)}
              className={`px-3 py-1.5 rounded-xl border font-semibold ${
                weekStart === thisWeekMonday
                  ? 'bg-taam-blue text-white border-taam-blue'
                  : 'bg-white border-taam-tile text-taam-charcoal hover:bg-taam-cream'
              }`}
            >
              Bu Hafta
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(nextWeekMonday)}
              className={`px-3 py-1.5 rounded-xl border font-semibold ${
                weekStart === nextWeekMonday
                  ? 'bg-taam-blue text-white border-taam-blue'
                  : 'bg-white border-taam-tile text-taam-charcoal hover:bg-taam-cream'
              }`}
            >
              Gelecek Hafta
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(addDays(weekStart, 7))}
              className="p-2 rounded-xl border border-taam-tile bg-white hover:bg-taam-cream text-taam-charcoal"
              aria-label="Sonraki Hafta"
            >
              <ChevronRight size={15} />
            </button>

            <span className="ml-2 px-3 py-1.5 rounded-xl bg-taam-cream text-taam-charcoal font-bold">
              {formatWeekRangeLabel(weekStart)}
            </span>

            {isWeekSavedInDb && !dirty && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                Kayıtlı Hafta
              </span>
            )}
            {!isWeekSavedInDb && !loading && (
              <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-semibold">
                Taslak (Henüz Kaydedilmedi)
              </span>
            )}
            {dirty && (
              <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-semibold">
                Kaydedilmemiş Değişiklik
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <History size={14} className="text-taam-gray" />
            <label htmlFor="saved-weeks-select" className="text-taam-gray font-semibold">
              Kayıtlı Haftalar:
            </label>
            <select
              id="saved-weeks-select"
              value={savedWeeks.includes(weekStart) ? weekStart : ''}
              onChange={(e) => {
                if (e.target.value) setWeekStart(e.target.value);
              }}
              className="px-2.5 py-1.5 rounded-xl border border-taam-tile bg-white text-taam-charcoal text-xs"
            >
              <option value="">
                {savedWeeks.length === 0 ? 'Henüz kayıtlı hafta yok' : 'Geçmiş hafta seçin...'}
              </option>
              {savedWeeks.map((wk) => (
                <option key={wk} value={wk}>
                  {formatWeekRangeLabel(wk)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-xs font-accent">
          {error}
        </div>
      )}

      {/* 7 Günlük Şift Matrisi */}
      <div className="bg-white rounded-2xl border border-taam-tile overflow-x-auto">
        {loading ? (
          <div className="p-5 space-y-3 animate-pulse" aria-label="Haftalık şift planı yükleniyor">
            <div className="h-8 bg-taam-tile/50 rounded-lg w-full" />
            <div className="h-12 bg-taam-tile/40 rounded-lg w-full" />
            <div className="h-12 bg-taam-tile/40 rounded-lg w-full" />
            <div className="h-12 bg-taam-tile/40 rounded-lg w-full" />
          </div>
        ) : activeEmployees.length === 0 ? (
          <div className="p-8 text-center font-accent text-xs text-taam-gray">
            Aktif personel bulunmuyor. Önce Personel Listesi sekmesinden personel onaylayın.
          </div>
        ) : (
          <table className="w-full text-xs font-accent min-w-[920px]">
            <thead className="bg-taam-cream/60 text-taam-gray">
              <tr>
                <th className="text-left p-3 sticky left-0 bg-taam-cream/95 z-10 min-w-[180px]">
                  Personel
                </th>
                {days.map((day, idx) => (
                  <th key={day} className="text-center p-2.5 min-w-[115px]">
                    <div className="font-bold text-taam-charcoal">{DAY_LABELS[idx]}</div>
                    <div className="text-[11px] font-normal text-taam-gray">
                      {formatShortDate(day)}
                    </div>
                  </th>
                ))}
                <th className="text-center p-2.5 min-w-[72px]">Çalışma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-taam-tile/60">
              {activeEmployees.map((emp) => {
                const workDays = days.filter((d) => grid[`${emp.id}_${d}`] !== OFF_VALUE).length;
                return (
                  <tr key={emp.id} className="hover:bg-taam-cream/20">
                    <td className="p-3 sticky left-0 bg-white z-10 border-r border-taam-tile/40">
                      <div className="font-bold text-taam-charcoal">{emp.full_name}</div>
                      <div className="text-[11px] text-taam-gray flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono text-taam-blue font-semibold">
                          {emp.personel_no || '—'}
                        </span>
                        <span>•</span>
                        <span>{emp.position_name || 'Pozisyon yok'}</span>
                      </div>
                      {/* Hızlı tüm hafta atama */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {shifts.slice(0, 3).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => handleSetRowShift(emp.id, s.id)}
                            title={`Tüm haftayı "${s.name}" yap`}
                            className="px-1.5 py-0.5 rounded bg-taam-cream hover:bg-taam-tile/60 text-[10px] text-taam-charcoal"
                          >
                            Tümü: {s.name.split(' ')[0]}
                          </button>
                        ))}
                      </div>
                    </td>

                    {days.map((day) => {
                      const cellKey = `${emp.id}_${day}`;
                      const cellVal = grid[cellKey] || emp.shift_id || defaultShiftId;
                      return (
                        <td key={day} className="p-2 text-center">
                          <select
                            aria-label={`${emp.full_name} ${day} vardiyası`}
                            value={cellVal}
                            onChange={(e) => handleCellChange(emp.id, day, e.target.value)}
                            className={`w-full px-2 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer ${getCellColorClass(
                              cellVal,
                              shiftMap,
                            )}`}
                          >
                            {shifts.map((s) => (
                              <option key={s.id} value={s.id} className="bg-white text-taam-charcoal">
                                {formatShiftOptionLabel(s)}
                              </option>
                            ))}
                            <option value={OFF_VALUE} className="bg-white text-rose-700 font-semibold">
                              İZİNLİ
                            </option>
                          </select>
                        </td>
                      );
                    })}

                    <td className="p-2 text-center font-bold text-taam-charcoal">
                      <span className="px-2 py-1 rounded-lg bg-taam-cream">
                        {workDays} gün
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-taam-cream/40 border-t border-taam-tile">
              <tr>
                <td className="p-3 font-bold text-taam-charcoal sticky left-0 bg-taam-cream/95 z-10">
                  Günlük Toplam
                </td>
                {dayStats.map((st) => (
                  <td key={st.day} className="p-2 text-center text-[11px]">
                    <span className="font-semibold text-emerald-700">{st.working} çalışan</span>
                    {st.off > 0 && (
                      <span className="block text-rose-600">{st.off} izinli</span>
                    )}
                  </td>
                ))}
                <td className="p-2 text-center text-[11px] text-taam-gray">—</td>
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Renk Açıklaması */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-accent text-taam-gray px-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-100 border border-amber-300" /> Sabah Vardiyası
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-indigo-100 border border-indigo-300" /> Akşam Vardiyası
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300" /> Esnek Vardiya
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-rose-100 border border-rose-300" /> İzinli
        </span>
      </div>
    </div>
  );
}

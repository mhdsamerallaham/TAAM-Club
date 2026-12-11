import { getStaffSupabase } from './supabase.js';
import { DEFAULT_SLOT_CONFIG } from '../../../src/features/staff/attendanceCalc.js';
import type {
  StaffEmploymentPeriod,
  StaffLeaveDayRecord,
  StaffSlotConfig,
} from '../../../src/features/staff/types.js';

const CACHE_TTL_MS = 60_000;
let cachedConfigs: { data: StaffSlotConfig[]; expiresAt: number } | null = null;

export function invalidateSlotConfigCache(): void {
  cachedConfigs = null;
}

export async function getStaffSlotConfigs(): Promise<StaffSlotConfig[]> {
  if (cachedConfigs && cachedConfigs.expiresAt > Date.now()) {
    return cachedConfigs.data;
  }
  const db = getStaffSupabase();
  const { data, error } = await db
    .from('staff_slot_configs')
    .select('*')
    .order('effective_from', { ascending: false });

  if (error || !data || data.length === 0) {
    return [DEFAULT_SLOT_CONFIG];
  }

  const normalized: StaffSlotConfig[] = (data as Record<string, unknown>[]).map((row) => ({
    id: String(row.id ?? ''),
    effective_from: String(row.effective_from),
    entry_slots: Array.isArray(row.entry_slots)
      ? (row.entry_slots as string[])
      : DEFAULT_SLOT_CONFIG.entry_slots,
    slot_window_minutes: Number(row.slot_window_minutes ?? 60),
    daily_standard_hours: Number(row.daily_standard_hours ?? 8),
    late_tolerance_minutes: Number(row.late_tolerance_minutes ?? 0),
    late_start_mode: row.late_start_mode === 'slot' ? 'slot' : 'actual',
    early_before_first_slot_to_first: row.early_before_first_slot_to_first !== false,
    leave_cutoff_time: String(row.leave_cutoff_time || '16:00').slice(0, 5),
    after_cutoff_checkin_mode:
      row.after_cutoff_checkin_mode === 'reject' ? 'reject' : 'accept_flagged',
    closed_weekdays: Array.isArray(row.closed_weekdays)
      ? (row.closed_weekdays as number[]).map(Number)
      : [],
    weekly_target_hours: Number(row.weekly_target_hours ?? 45),
    created_by: row.created_by ? String(row.created_by) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
  }));

  cachedConfigs = { data: normalized, expiresAt: Date.now() + CACHE_TTL_MS };
  return normalized;
}

export async function getEmploymentPeriodsByEmployee(
  employeeId?: string,
): Promise<Map<string, StaffEmploymentPeriod[]>> {
  const db = getStaffSupabase();
  let q = db
    .from('staff_employment_periods')
    .select('id, employee_id, active_from, active_to')
    .order('active_from', { ascending: true });

  if (employeeId) {
    q = q.eq('employee_id', employeeId);
  }

  const { data } = await q;
  const map = new Map<string, StaffEmploymentPeriod[]>();
  for (const row of (data ?? []) as StaffEmploymentPeriod[]) {
    if (!row.employee_id) continue;
    const arr = map.get(row.employee_id) ?? [];
    arr.push(row);
    map.set(row.employee_id, arr);
  }
  return map;
}

/**
 * Migration 010 henüz backfill edilmemiş veya dönemi olmayan aktif personel için
 * güvenli fallback dönem üretir (onay veya kayıt tarihinden itibaren).
 */
export function resolveEmployeePeriods(
  emp: { id: string; status: string; approved_at?: string | null; created_at?: string | null },
  periodsMap: Map<string, StaffEmploymentPeriod[]>,
): StaffEmploymentPeriod[] {
  const existing = periodsMap.get(emp.id);
  if (existing && existing.length > 0) return existing;
  if (emp.status === 'active') {
    const startIso = emp.approved_at || emp.created_at || new Date().toISOString();
    return [{ employee_id: emp.id, active_from: startIso.slice(0, 10), active_to: null }];
  }
  return [];
}

export async function getLeaveDaysByEmployee(
  startDate: string,
  endDate: string,
  employeeId?: string,
): Promise<Map<string, StaffLeaveDayRecord[]>> {
  const db = getStaffSupabase();
  let q = db
    .from('staff_leave_days')
    .select('id, employee_id, leave_date, recorded_at, source, status, revoked_at, revoked_reason, cutoff_used')
    .gte('leave_date', startDate)
    .lte('leave_date', endDate);

  if (employeeId) {
    q = q.eq('employee_id', employeeId);
  }

  const { data } = await q;
  const map = new Map<string, StaffLeaveDayRecord[]>();
  for (const row of (data ?? []) as StaffLeaveDayRecord[]) {
    const arr = map.get(row.employee_id) ?? [];
    arr.push(row);
    map.set(row.employee_id, arr);
  }
  return map;
}

/**
 * Bir izinli günde sonradan gerçek QR girişi veya yönetici düzeltmesi gelirse
 * mevcut aktif izinli kaydını SİLMEZ, status='revoked' olarak günceller.
 */
export async function revokeActiveLeaveDay(
  employeeId: string,
  leaveDate: string,
  reason: 'qr_giriş_geldi' | 'yönetici_düzeltmesi' | 'yönetici_iptali',
): Promise<boolean> {
  const db = getStaffSupabase();
  const { data, error } = await db
    .from('staff_leave_days')
    .update({
      status: 'revoked',
      revoked_at: new Date().toISOString(),
      revoked_reason: reason,
    })
    .eq('employee_id', employeeId)
    .eq('leave_date', leaveDate)
    .eq('status', 'active')
    .select('id');

  if (error) return false;
  return Array.isArray(data) && data.length > 0;
}

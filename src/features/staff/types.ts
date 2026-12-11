export type EmployeeStatus = 'pending' | 'active' | 'inactive';
export type AttendanceAction = 'in' | 'out';
export type ConsentDocType = 'kvkk_aydinlatma' | 'personel_sozlesme';
export type LateStartMode = 'actual' | 'slot';
export type AfterCutoffCheckinMode = 'accept_flagged' | 'reject';
export type DailyAttendanceStatus = 'worked' | 'leave' | 'pending' | 'missing_out' | 'after_cutoff';

export interface StaffSlotConfig {
  id?: string;
  effective_from: string; // YYYY-MM-DD (Europe/Istanbul)
  entry_slots: string[]; // örn. ['10:00', '12:00', '14:00']
  slot_window_minutes: number; // varsayılan 60
  daily_standard_hours: number; // varsayılan 8
  late_tolerance_minutes: number; // varsayılan 0
  late_start_mode: LateStartMode; // varsayılan 'actual'
  early_before_first_slot_to_first: boolean; // varsayılan true
  leave_cutoff_time: string; // varsayılan '16:00'
  after_cutoff_checkin_mode: AfterCutoffCheckinMode; // varsayılan 'accept_flagged'
  closed_weekdays: number[]; // 0=Pazar, 1=Pzt..6=Cmt (varsayılan [])
  weekly_target_hours: number; // varsayılan 45 (sadece bilgilendirme/ilerleme çubuğu)
  created_by?: string | null;
  created_at?: string;
}

export interface StaffEmploymentPeriod {
  id?: string;
  employee_id?: string;
  active_from: string; // YYYY-MM-DD
  active_to: string | null; // YYYY-MM-DD veya null (hâlâ aktif)
}

export interface StaffLeaveDayRecord {
  id?: string;
  employee_id: string;
  leave_date: string; // YYYY-MM-DD (Europe/Istanbul)
  recorded_at?: string;
  source: 'auto' | 'manual';
  status: 'active' | 'revoked';
  revoked_at?: string | null;
  revoked_reason?: string | null;
  cutoff_used: string;
}

export interface StaffPosition {
  id: string;
  name: string;
  is_active: boolean;
}

export interface StaffEmployeePublic {
  id: string;
  personel_no: string | null;
  full_name: string;
  phone: string;
  email: string | null;
  status: EmployeeStatus;
  position_id: string | null;
  position_name?: string | null;
  must_change_password: boolean;
  approved_at: string | null;
  created_at: string;
}

export interface AttendanceLogRecord {
  id: string;
  employee_id: string | null;
  type: AttendanceAction;
  at_utc: string; // ISO UTC string
  source: 'qr' | 'admin_manual';
  edited_by?: string | null;
  edit_reason?: string | null;
}

export interface SlotAssignmentResult {
  slot: string; // '10:00' | '12:00' | '14:00'
  slotMinutesOfDay: number;
  isOnTime: boolean;
  isLate: boolean;
  lateMinutes: number;
  countStartUtc: string;
  countStartTime: string; // HH:MM
}

export interface DailyAttendanceRow {
  dateIstanbul: string; // YYYY-MM-DD (Europe/Istanbul)
  firstInIso: string | null;
  lastOutIso: string | null;
  firstInTime: string | null; // HH:MM
  lastOutTime: string | null; // HH:MM
  countedSlot: string | null; // '10:00' | '12:00' | '14:00' | null
  countStartTime: string | null; // HH:MM
  isOnTime: boolean;
  lateMinutes: number;
  workedMinutes: number;
  overtimeMinutes: number;
  missingMinutes: number;
  status: DailyAttendanceStatus;
  isMissingOut: boolean;
  isOvernight: boolean;
  isAfterCutoff: boolean;
  leaveSource?: 'auto' | 'manual' | null;
  sessionsCount: number;
  logIds: string[];
}

export interface WeeklyAttendanceSummary {
  weekStartDate: string; // YYYY-MM-DD (Monday)
  weekEndDate: string; // YYYY-MM-DD (Sunday)
  workedMinutes: number;
  targetMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  missingMinutes: number;
  lateDays: number;
  totalLateMinutes: number;
  leaveDays: number;
  missingOutCount: number;
}

export interface MonthlyAttendanceSummary {
  month: string; // YYYY-MM
  totalWorkedMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  missingMinutes: number;
  lateDays: number;
  totalLateMinutes: number;
  leaveDays: number;
  missingOutCount: number;
  daysWorked: number;
  dailyRows: DailyAttendanceRow[];
  weeklySummaries: WeeklyAttendanceSummary[];
  currentWeek: WeeklyAttendanceSummary | null;
}

export interface ConsentDocument {
  id: string;
  document_type: ConsentDocType;
  version: string;
  title: string;
  content: string;
  published_at: string;
}

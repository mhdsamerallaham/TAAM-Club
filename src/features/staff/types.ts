export type EmployeeStatus = 'pending' | 'active' | 'inactive';
export type AttendanceAction = 'in' | 'out';
export type ConsentDocType = 'kvkk_aydinlatma' | 'personel_sozlesme';

export interface StaffShift {
  id: string;
  name: string;
  start_time: string | null; // 'HH:MM' or 'HH:MM:SS' or null (flexible)
  end_time: string | null;
  late_tolerance_min: number;
  weekly_target_hours: number;
  weekly_off_day: number; // 0=Pazar, 1=Pzt..6=Cmt
  is_default?: boolean;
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
  shift_id: string | null;
  position_id: string | null;
  position_name?: string | null;
  shift?: StaffShift | null;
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

export interface DailyAttendanceRow {
  dateIstanbul: string; // YYYY-MM-DD (shift start date in Europe/Istanbul)
  firstInIso: string | null;
  lastOutIso: string | null;
  firstInTime: string | null; // HH:MM
  lastOutTime: string | null; // HH:MM
  workedMinutes: number;
  lateMinutes: number;
  isMissingOut: boolean;
  isOvernight: boolean;
  sessionsCount: number;
  logIds: string[];
}

export interface WeeklyAttendanceSummary {
  weekStartDate: string; // YYYY-MM-DD (Monday in Europe/Istanbul)
  weekEndDate: string; // YYYY-MM-DD (Sunday)
  workedMinutes: number;
  targetMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  lateDays: number;
  totalLateMinutes: number;
  missingOutCount: number;
}

export interface MonthlyAttendanceSummary {
  month: string; // YYYY-MM
  totalWorkedMinutes: number;
  regularMinutes: number;
  overtimeMinutes: number;
  lateDays: number;
  totalLateMinutes: number;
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

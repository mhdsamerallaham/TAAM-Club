import type { ApiReq } from './http.js';
import { readSignedCookie, STAFF_SESSION_COOKIE, KIOSK_SESSION_COOKIE } from './cookies.js';
import { sha256Hex } from './crypto.js';
import { getStaffSupabase } from './supabase.js';
import type { ConsentDocument, StaffEmployeePublic } from '../../../src/features/staff/types.js';

export interface AuthenticatedEmployee {
  sessionId: string;
  employee: StaffEmployeePublic;
  needsEmailUpdate: boolean;
  pendingConsents: ConsentDocument[];
}

const META_CACHE_TTL_MS = 60_000;
let cachedConsents: { data: ConsentDocument[]; expiresAt: number } | null = null;
let cachedSettings: { data: Record<string, string>; expiresAt: number } | null = null;

export function invalidateStaffMetaCache(): void {
  cachedConsents = null;
  cachedSettings = null;
}

export async function getLatestConsentDocuments(): Promise<ConsentDocument[]> {
  if (cachedConsents && cachedConsents.expiresAt > Date.now()) {
    return cachedConsents.data;
  }
  const db = getStaffSupabase();
  const { data } = await db
    .from('staff_consent_documents')
    .select('*')
    .order('published_at', { ascending: false });

  const latestByType = new Map<string, ConsentDocument>();
  for (const doc of (data ?? []) as ConsentDocument[]) {
    if (!latestByType.has(doc.document_type)) {
      latestByType.set(doc.document_type, doc);
    }
  }
  const result = Array.from(latestByType.values());
  cachedConsents = { data: result, expiresAt: Date.now() + META_CACHE_TTL_MS };
  return result;
}

export async function getAuthenticatedEmployee(req: ApiReq): Promise<AuthenticatedEmployee | null> {
  const rawToken = readSignedCookie(req, STAFF_SESSION_COOKIE);
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const db = getStaffSupabase();
  const nowIso = new Date().toISOString();

  const { data: session } = await db
    .from('staff_sessions')
    .select('id, employee_id, expires_at, revoked_at')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .gt('expires_at', nowIso)
    .maybeSingle();

  if (!session) return null;

  const [{ data: emp }, latestDocs, { data: accepted }] = await Promise.all([
    db
      .from('staff_employees')
      .select(
        'id, personel_no, full_name, phone, email, status, shift_id, position_id, must_change_password, approved_at, created_at, shift:staff_shifts(*), position:staff_positions(id, name)',
      )
      .eq('id', session.employee_id)
      .maybeSingle(),
    getLatestConsentDocuments(),
    db
      .from('staff_consents')
      .select('document_type, version')
      .eq('employee_id', session.employee_id),
  ]);

  if (!emp || emp.status === 'inactive') return null;

  const acceptedSet = new Set(
    (accepted ?? []).map((a: { document_type: string; version: string }) => `${a.document_type}:${a.version}`),
  );
  const pendingConsents = latestDocs.filter((d) => !acceptedSet.has(`${d.document_type}:${d.version}`));

  const posObj = Array.isArray(emp.position) ? emp.position[0] : emp.position;
  const shiftObj = Array.isArray(emp.shift) ? emp.shift[0] : emp.shift;

  const publicEmp: StaffEmployeePublic = {
    id: emp.id,
    personel_no: emp.personel_no,
    full_name: emp.full_name,
    phone: emp.phone,
    email: emp.email,
    status: emp.status,
    shift_id: emp.shift_id,
    position_id: emp.position_id,
    position_name: posObj?.name ?? null,
    shift: shiftObj ?? null,
    must_change_password: Boolean(emp.must_change_password),
    approved_at: emp.approved_at,
    created_at: emp.created_at,
  };

  return {
    sessionId: session.id,
    employee: publicEmp,
    needsEmailUpdate: !emp.email,
    pendingConsents,
  };
}

export interface AuthenticatedKiosk {
  id: string;
  device_label: string;
}

const KIOSK_CACHE_TTL_MS = 30_000;
const KIOSK_LAST_SEEN_THROTTLE_MS = 5 * 60 * 1000; // 5 dakikada en fazla 1 UPDATE
const kioskSessionCache = new Map<string, { kiosk: AuthenticatedKiosk; expiresAt: number }>();
const kioskLastSeenSentAt = new Map<string, number>();

export function invalidateKioskSessionCache(): void {
  kioskSessionCache.clear();
}

export async function getAuthenticatedKiosk(req: ApiReq): Promise<AuthenticatedKiosk | null> {
  const rawToken = readSignedCookie(req, KIOSK_SESSION_COOKIE);
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const now = Date.now();
  const cached = kioskSessionCache.get(tokenHash);
  if (cached && cached.expiresAt > now) {
    return cached.kiosk;
  }

  const db = getStaffSupabase();
  const { data: kiosk } = await db
    .from('staff_kiosk_sessions')
    .select('id, device_label, revoked_at')
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .maybeSingle();

  if (!kiosk) {
    kioskSessionCache.delete(tokenHash);
    return null;
  }

  const authKiosk: AuthenticatedKiosk = { id: kiosk.id, device_label: kiosk.device_label };
  kioskSessionCache.set(tokenHash, { kiosk: authKiosk, expiresAt: now + KIOSK_CACHE_TTL_MS });

  // last_seen_at yazımını 5 dakikada en fazla 1 kez yap (her 2 sn poll'da DB UPDATE engellenir)
  const lastUpdated = kioskLastSeenSentAt.get(kiosk.id) ?? 0;
  if (now - lastUpdated >= KIOSK_LAST_SEEN_THROTTLE_MS) {
    kioskLastSeenSentAt.set(kiosk.id, now);
    void db
      .from('staff_kiosk_sessions')
      .update({ last_seen_at: new Date(now).toISOString() })
      .eq('id', kiosk.id);
  }

  return authKiosk;
}

export async function getStaffSettingsMap(): Promise<Record<string, string>> {
  if (cachedSettings && cachedSettings.expiresAt > Date.now()) {
    return cachedSettings.data;
  }
  const db = getStaffSupabase();
  const { data } = await db.from('staff_settings').select('key, value');
  const map: Record<string, string> = {};
  for (const row of data ?? []) {
    map[row.key] = row.value;
  }
  cachedSettings = { data: map, expiresAt: Date.now() + META_CACHE_TTL_MS };
  return map;
}

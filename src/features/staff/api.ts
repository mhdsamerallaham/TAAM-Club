import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

let cachedCsrfToken = '';

export function setCsrfToken(token: string | undefined): void {
  if (token) cachedCsrfToken = token;
}

function readCsrfFromDocumentCookie(): string {
  if (typeof document === 'undefined') return cachedCsrfToken;
  const match = document.cookie.match(/(?:^|;\s*)taam_staff_csrf=([^;]+)/);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return cachedCsrfToken;
}

export async function staffFetch<T = Record<string, unknown>>(
  url: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<T> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {};
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
    const csrf = readCsrfFromDocumentCookie();
    if (csrf) headers['X-CSRF-Token'] = csrf;
  }

  const res = await fetch(url, {
    method,
    credentials: 'include',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string; csrfToken?: string };
  if (data && typeof data === 'object' && 'csrfToken' in data && typeof data.csrfToken === 'string') {
    setCsrfToken(data.csrfToken);
  }
  if (!res.ok) {
    throw new Error(data.error || `İstek başarısız (${res.status})`);
  }
  return data;
}

async function getSupabaseAdminBearer(): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase bağlantısı yapılandırılmamış.');
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error(
      'Bu bölüm için gerçek Supabase yönetici hesabı (info@taamclub.com) ile giriş yapılmalıdır. Yerel test oturumu sunucu API yetkisi vermez.',
    );
  }
  return token;
}

export async function adminStaffFetch<T = Record<string, unknown>>(
  url: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<T> {
  const token = await getSupabaseAdminBearer();
  const method = options.method || 'GET';
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
  };
  if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Yönetici isteği başarısız (${res.status})`);
  }
  return data;
}

export async function downloadAdminExcel(month: string): Promise<void> {
  const token = await getSupabaseAdminBearer();
  const res = await fetch(`/api/staff/admin/export-excel?month=${encodeURIComponent(month)}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Excel indirilemedi.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `taam-mesai-${month}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function downloadWeeklyScheduleExcel(weekStart: string): Promise<void> {
  const token = await getSupabaseAdminBearer();
  const res = await fetch(
    `/api/staff/admin/export-excel?mode=schedule&weekStart=${encodeURIComponent(weekStart)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Haftalık şift Excel dosyası indirilemedi.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `taam-sift-${weekStart}.xlsx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

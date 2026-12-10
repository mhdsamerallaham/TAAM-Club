import { supabase, isSupabaseConfigured } from '@/lib/supabase/client';

async function getAdminJwt(): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase bağlantısı yapılandırılmamış.');
  }
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) {
    throw new Error(
      'Google Yorumlar modülü için gerçek Supabase yönetici hesabı (info@taamclub.com) ile giriş yapılmalıdır.',
    );
  }
  return token;
}

export async function gbpAdminFetch<T = Record<string, unknown>>(
  url: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {},
): Promise<T> {
  const token = await getAdminJwt();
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
    throw new Error(data.error || `Google Yorumlar isteği başarısız (${res.status})`);
  }
  return data;
}

import type { ApiReq } from './http.js';
import { getStaffSupabase } from './supabase.js';

export interface VerifiedAdmin {
  id: string;
  email: string;
}

/**
 * Mevcut Supabase admin oturumunu (Authorization: Bearer <access_token>) doğrular.
 * Yeni ayrı admin auth yazmaz; `is_taam_admin()` ile birebir aynı yetki kuralını uygular.
 * Yerel test fallback'leri (JWT üretmeyen hesaplar) bu uç noktalarda KABUL EDİLMEZ.
 */
export async function verifyAdminRequest(req: ApiReq): Promise<VerifiedAdmin | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 20) {
    return null;
  }

  try {
    const db = getStaffSupabase();
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user) {
      return null;
    }

    const email = (data.user.email || '').toLowerCase();
    const role = (data.user.app_metadata?.role as string | undefined) || '';
    const isAdmin = role === 'admin' || email === 'info@taamclub.com';

    if (!isAdmin) {
      return null;
    }

    return {
      id: data.user.id,
      email,
    };
  } catch {
    return null;
  }
}

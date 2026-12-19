import type { ApiReq } from './http.js';
import { getStaffSupabase } from './supabase.js';
import { sha256Hex } from './crypto.js';

export interface VerifiedAdmin {
  id: string;
  email: string;
}

export const ADMIN_TOKEN_CACHE_TTL_MS = 15_000;
const verifiedAdminCache = new Map<string, { admin: VerifiedAdmin; expiresAt: number }>();

/**
 * Mevcut Supabase admin oturumunu (Authorization: Bearer <access_token>) doğrular.
 * Yeni ayrı admin auth yazmaz; `is_taam_admin()` ile birebir aynı yetki kuralını uygular:
 * Yalnızca `app_metadata.role === 'admin'` kabul edilir (e-posta tabanlı fallback yoktur).
 * Yerel test fallback'leri (JWT üretmeyen hesaplar) bu uç noktalarda KABUL EDİLMEZ.
 * Aynı geçerli JWT için 15 sn bellek önbelleği (SHA-256 hash anahtarlı) kullanır.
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

  const tokenKey = sha256Hex(token);
  const now = Date.now();
  const hit = verifiedAdminCache.get(tokenKey);
  if (hit && hit.expiresAt > now) {
    return hit.admin;
  }

  try {
    const db = getStaffSupabase();
    const { data, error } = await db.auth.getUser(token);
    if (error || !data?.user) {
      verifiedAdminCache.delete(tokenKey);
      return null;
    }

    const email = (data.user.email || '').toLowerCase();
    const role = (data.user.app_metadata?.role as string | undefined) || '';
    const isAdmin = role === 'admin';

    if (!isAdmin) {
      return null;
    }

    const admin: VerifiedAdmin = {
      id: data.user.id,
      email,
    };

    if (verifiedAdminCache.size > 100) {
      verifiedAdminCache.clear();
    }
    verifiedAdminCache.set(tokenKey, { admin, expiresAt: now + ADMIN_TOKEN_CACHE_TTL_MS });

    return admin;
  } catch {
    return null;
  }
}

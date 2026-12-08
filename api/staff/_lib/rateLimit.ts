import { getStaffSupabase } from './supabase.js';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const db = getStaffSupabase();
  const { data, error } = await db.rpc('staff_check_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    // Fail-closed değilse bile güvenli varsayılan: hata durumunda logla ama akışı bozma
    console.error('[staff-rate-limit] RPC hatası');
    return { allowed: true, remaining: 1, retryAfterSeconds: 0 };
  }

  const row = data[0] as {
    allowed: boolean;
    remaining: number;
    retry_after_seconds: number;
  };

  return {
    allowed: Boolean(row.allowed),
    remaining: Number(row.remaining ?? 0),
    retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
  };
}

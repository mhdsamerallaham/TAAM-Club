import { getStaffSupabase } from './supabase.js';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  unavailable?: boolean;
}

export interface RateLimitOptions {
  /**
   * Varsayılan true (fail-closed): RPC veya ağ hatasında isteği reddeder (429/503).
   * Yalnızca gerçekten kritik olmayan uçlarda explicit olarak `false` verilebilir.
   */
  failClosed?: boolean;
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  options?: RateLimitOptions,
): Promise<RateLimitResult> {
  const failClosed = options?.failClosed !== false;

  try {
    const db = getStaffSupabase();
    const { data, error } = await db.rpc('staff_check_rate_limit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });

    if (error || !Array.isArray(data) || data.length === 0) {
      console.error('[staff-rate-limit] RPC hatası:', error?.message || 'empty response');
      if (failClosed) {
        return { allowed: false, remaining: 0, retryAfterSeconds: 60, unavailable: true };
      }
      return { allowed: true, remaining: 1, retryAfterSeconds: 0, unavailable: true };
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
  } catch (err) {
    console.error('[staff-rate-limit] Beklenmeyen hata:', err instanceof Error ? err.message : err);
    if (failClosed) {
      return { allowed: false, remaining: 0, retryAfterSeconds: 60, unavailable: true };
    }
    return { allowed: true, remaining: 1, retryAfterSeconds: 0, unavailable: true };
  }
}

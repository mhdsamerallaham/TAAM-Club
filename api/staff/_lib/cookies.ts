import crypto from 'node:crypto';
import type { ApiReq, ApiRes } from './http.js';
import { signHmac, verifyHmac, generateSecureToken } from './crypto.js';

export const STAFF_SESSION_COOKIE = 'taam_staff_sid';
export const KIOSK_SESSION_COOKIE = 'taam_kiosk_sid';
export const CSRF_COOKIE = 'taam_staff_csrf';

export function parseCookies(req: ApiReq): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

function appendSetCookie(res: ApiRes, cookieStr: string): void {
  const prev = res.getHeader('Set-Cookie');
  if (!prev) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(prev), cookieStr]);
  }
}

function isProdLike(): boolean {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

export function setSignedHttpOnlyCookie(
  res: ApiRes,
  name: string,
  rawToken: string,
  maxAgeSeconds: number,
): void {
  const signed = signHmac(rawToken);
  const parts = [
    `${name}=${encodeURIComponent(signed)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isProdLike()) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export function clearCookie(res: ApiRes, name: string): void {
  const parts = [`${name}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isProdLike()) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
}

export function ensureCsrfCookie(req: ApiReq, res: ApiRes): string {
  const cookies = parseCookies(req);
  if (cookies[CSRF_COOKIE] && cookies[CSRF_COOKIE].length >= 16) {
    return cookies[CSRF_COOKIE];
  }
  const token = generateSecureToken(24);
  const parts = [
    `${CSRF_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 30}`,
  ];
  if (isProdLike()) parts.push('Secure');
  appendSetCookie(res, parts.join('; '));
  return token;
}

export function readSignedCookie(req: ApiReq, name: string): string | null {
  const cookies = parseCookies(req);
  const signed = cookies[name];
  if (!signed) return null;
  return verifyHmac(signed);
}

/**
 * Verifies CSRF protection for state-changing cookie requests:
 *  1. Mandatory Same-Origin check via Origin & Host headers (missing Origin is rejected)
 *  2. Double-submit CSRF token match with constant-time comparison
 */
export function verifyCsrf(req: ApiReq): boolean {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) {
    return false;
  }

  try {
    const originHost = new URL(origin).host;
    if (originHost !== host) {
      return false;
    }
  } catch {
    return false;
  }

  const cookies = parseCookies(req);
  const cookieToken = cookies[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];
  if (!cookieToken || typeof headerToken !== 'string' || !headerToken) {
    return false;
  }
  const bufCookie = Buffer.from(cookieToken, 'utf8');
  const bufHeader = Buffer.from(headerToken, 'utf8');
  if (bufCookie.length !== bufHeader.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufCookie, bufHeader);
}

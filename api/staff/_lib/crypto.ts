import crypto from 'node:crypto';

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const actualBuf = crypto.scryptSync(plainPassword, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Generates a cryptographically secure random token (>=128-bit entropy; default 256-bit).
 */
export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function getSessionSecret(): string {
  const secret = process.env.STAFF_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('STAFF_SESSION_SECRET_INVALID');
  }
  return secret;
}

export function signHmac(value: string): string {
  const mac = crypto.createHmac('sha256', getSessionSecret()).update(value, 'utf8').digest('base64url');
  return `${value}.${mac}`;
}

export function verifyHmac(signedValue: string): string | null {
  const idx = signedValue.lastIndexOf('.');
  if (idx <= 0) return null;
  const payload = signedValue.slice(0, idx);
  const sig = signedValue.slice(idx + 1);
  const expected = crypto.createHmac('sha256', getSessionSecret()).update(payload, 'utf8').digest('base64url');

  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? payload : null;
}

export function generateOtp6(): string {
  // Cryptographically uniform 6-digit code (000000 - 999999)
  const n = crypto.randomInt(0, 1_000_000);
  return String(n).padStart(6, '0');
}

export function hashOtp(employeeId: string, otpCode: string): string {
  return crypto
    .createHmac('sha256', getSessionSecret())
    .update(`otp:${employeeId}:${otpCode}`, 'utf8')
    .digest('hex');
}

export function generateTemporaryPassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnpqrstuvwxyz';
  const digits = '23456789';
  const pick = (chars: string) => chars[crypto.randomInt(0, chars.length)];
  const raw = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(digits),
    pick(upper),
    pick(lower),
  ];
  // Fisher-Yates shuffle
  for (let i = raw.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return raw.join('');
}

/**
 * Normalizes Turkish mobile phone numbers to E.164 format (+905XXXXXXXXX).
 * Returns null if invalid.
 */
export function normalizeTrPhone(raw: string): string | null {
  const digits = String(raw || '').replace(/\D/g, '');
  let core = digits;
  if (core.startsWith('90') && core.length === 12) {
    core = core.slice(2);
  } else if (core.startsWith('0') && core.length === 11) {
    core = core.slice(1);
  }
  if (core.length !== 10 || !core.startsWith('5')) {
    return null;
  }
  return `+90${core}`;
}

export function formatKioskDisplayName(fullName: string, maskSurname: boolean): string {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!maskSurname) return cleaned;
  const parts = cleaned.split(' ');
  if (parts.length < 2) return cleaned;
  const surname = parts[parts.length - 1];
  const firstNames = parts.slice(0, -1).join(' ');
  return `${firstNames} ${surname[0].toUpperCase()}.`;
}

export function isStrongPassword(password: string): boolean {
  return typeof password === 'string' && password.length >= 8 && password.length <= 128;
}

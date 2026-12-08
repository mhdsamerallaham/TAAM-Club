// Gizli path'ler ortam değişkeninden okunur.
// NOT: VITE_* değerleri istemci bundle'ına gömülür; gerçek koruma sunucu tarafı
// kimlik doğrulama ve middleware bot engelidir. Path gizliliği yalnızca ek katmandır.

function normalizePath(raw: string | undefined, fallback: string): string {
  const val = (raw ?? fallback).trim();
  if (!val) return fallback;
  const withSlash = val.startsWith('/') ? val : `/${val}`;
  return withSlash.replace(/\/+$/, '') || fallback;
}

export const STAFF_PORTAL_PATH = normalizePath(
  import.meta.env.VITE_STAFF_PORTAL_PATH as string | undefined,
  '/personel-portali',
);

export const KIOSK_PATH = normalizePath(
  import.meta.env.VITE_KIOSK_PATH as string | undefined,
  '/qr-olusturucu',
);

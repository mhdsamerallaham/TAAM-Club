/**
 * Vercel Routing Middleware (Framework-agnostic Web Standard Request/Response).
 * - Gizli Personel ve Kiosk path'leri ile /api/staff/* için bilinen arama/AI botlarını 403 ile engeller.
 * - Bu path'lere X-Robots-Tag (noindex/noai), Cache-Control: no-store ve Referrer-Policy: no-referrer basar.
 * - Yalnızca Personel Portalı path'inde QR tarama için `Permissions-Policy: camera=(self)` izni verir;
 *   sitenin geri kalanında `vercel.json` global `camera=()` kuralı aynen korunur.
 */

const BLOCKED_BOT_REGEX =
  /(gptbot|chatgpt-user|oai-searchbot|claudebot|claude-web|claude-searchbot|claude-user|anthropic-ai|google-extended|googlebot|bingbot|ccbot|perplexitybot|perplexity-user|bytespider|amazonbot|applebot|applebot-extended|cohere-ai|meta-externalagent|duckassistbot|yandexbot|baiduspider|semrushbot|ahrefsbot|mj12bot|dotbot)/i;

const NOINDEX_HEADER =
  'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai';

function normalizePath(raw: string | undefined, fallback: string): string {
  const val = (raw || fallback).trim();
  const withSlash = val.startsWith('/') ? val : `/${val}`;
  return withSlash.replace(/\/+$/, '') || fallback;
}

export const config = {
  matcher: [
    '/personel-portali',
    '/personel-portali/:path*',
    '/personel-portal%C4%B1',
    '/personel-portal%C4%B1/:path*',
    '/qr-olusturucu',
    '/qr-olusturucu/:path*',
    '/qr-olu%C5%9Fturucu',
    '/qr-olu%C5%9Fturucu/:path*',
    '/api/staff/:path*',
  ],
};

export default function middleware(request: Request): Response | undefined {
  const url = new URL(request.url);
  let pathname = url.pathname.replace(/\/+$/, '') || '/';
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    // keep raw pathname
  }

  const staffPortalPath = normalizePath(process.env.STAFF_PORTAL_PATH, '/personel-portali');
  const kioskPath = normalizePath(process.env.KIOSK_PATH, '/qr-olusturucu');

  const isStaffPortal =
    pathname === staffPortalPath ||
    pathname.startsWith(`${staffPortalPath}/`) ||
    pathname === '/personel-portali' ||
    pathname === '/personel-portalı';
  const isKiosk =
    pathname === kioskPath ||
    pathname.startsWith(`${kioskPath}/`) ||
    pathname === '/qr-olusturucu' ||
    pathname === '/qr-oluşturucu';
  const isStaffApi = pathname === '/api/staff' || pathname.startsWith('/api/staff/');

  if (!isStaffPortal && !isKiosk && !isStaffApi) {
    // Mevcut site rotalarına sıfır müdahale
    return undefined;
  }

  const ua = request.headers.get('user-agent') || '';
  if (BLOCKED_BOT_REGEX.test(ua)) {
    return new Response('Forbidden', {
      status: 403,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Robots-Tag': NOINDEX_HEADER,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    });
  }

  // Vercel Routing Middleware passthrough header injection (`x-middleware-next: 1`)
  const headers = new Headers();
  headers.set('x-middleware-next', '1');
  headers.set('X-Robots-Tag', NOINDEX_HEADER);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('X-Content-Type-Options', 'nosniff');

  if (isStaffPortal) {
    // Kamera izni YALNIZCA personel QR sayfasında açık
    headers.set('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self), payment=()');
  } else if (isKiosk) {
    // Kiosk QR oluşturucuda 100m işletme konum kilidi için geolocation=(self) açık
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self), payment=()');
  } else {
    headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  }

  return new Response(null, { headers });
}

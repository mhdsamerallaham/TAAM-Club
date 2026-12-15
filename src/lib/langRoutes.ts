import type { Language } from '@/types';

/**
 * Checks whether a pathname represents an English route:
 * - `/en` (English homepage)
 * - `/en/...` (legacy prefix)
 * - `/<page>/en` (canonical suffix pattern)
 */
export function isEnglishPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return clean === '/en' || clean.endsWith('/en') || clean.startsWith('/en/');
}

/**
 * Strips `/en` prefix or suffix to return the canonical Turkish base path.
 */
export function stripEnPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/en') return '/';
  if (clean.endsWith('/en')) {
    const stripped = clean.slice(0, -3);
    return stripped || '/';
  }
  if (clean.startsWith('/en/')) {
    const stripped = clean.slice(3);
    return stripped || '/';
  }
  return clean;
}

/**
 * Converts any internal path to the target language URL:
 * - TR: `/`, `/menu`, `/franchise`, `/menu/smash-burger`
 * - EN: `/en`, `/menu/en`, `/franchise/en`, `/menu/smash-burger/en`
 */
export function toLocalizedPath(path: string, lang: Language): string {
  const [rawPath, hashPart] = path.split('#');
  const base = stripEnPath(rawPath || '/');
  const suffix = hashPart ? `#${hashPart}` : '';

  if (lang === 'tr') {
    return `${base}${suffix}`;
  }

  if (base === '/') {
    return `/en${suffix}`;
  }

  return `${base}/en${suffix}`;
}

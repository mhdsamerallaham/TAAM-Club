/**
 * TAAM Gastro-Market E-Ticaret Görünürlük ve Resmi Şirket Ayarları
 *
 * STORE_PUBLIC_ENABLED = false iken:
 * - Navbar, Footer ve sitemap.xml içinde mağaza/sepet linki GÖRÜNMEZ.
 * - Mağaza sayfaları noindex, nofollow olarak işaretlenir (Google'da çıkmaz).
 * - Doğrudan link (https://www.taamclub.com/magaza) üzerinden tüm alışveriş,
 *   sepet, ödeme adımları ve yasal sözleşmeler eksiksiz çalışır (Banka Sanal POS incelemesi için).
 *
 * VakıfBank Sanal POS onayı ve canlı entegrasyon tamamlandığında `true` yapılması yeterlidir.
 */
export const STORE_PUBLIC_ENABLED = false;

export const STORE_ROUTE_PREFIXES = [
  '/magaza',
  '/sepet',
  '/siparis-takip',
  '/mesafeli-satis-sozlesmesi',
  '/on-bilgilendirme-formu',
  '/iptal-ve-iade-kosullari',
  '/gizlilik-ve-kvkk',
] as const;

export function isStoreRoute(pathname: string): boolean {
  const clean = pathname.replace(/\/en\/?$/, '') || '/';
  return STORE_ROUTE_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

export const COMPANY_LEGAL_INFO = {
  tradeName: 'TAAM MARKET VE TURİZM İŞLETMELERİ ANONİM ŞİRKETİ',
  brandName: 'TAAM Club Gastro-Market',
  address: 'Mevlana Mah. 881. Sk. No: 13 İç Kapı No: 21, Gaziosmanpaşa / İstanbul',
  taxOffice: 'Küçükköy',
  taxNumber: '6312088976',
  mersis: '0631208897600001',
  tradeRegistryNo: '1131242',
  chamber: 'İstanbul Ticaret Odası',
  phone: '0539 389 15 37',
  email: 'info@taamclub.com',
  website: 'https://www.taamclub.com',
  cargoCarrier: 'Yurtiçi Kargo',
} as const;

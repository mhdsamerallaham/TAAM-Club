export interface TikTokVideoItem {
  id: string;
  src: string;
  thumbnailUrl: string;
  uploadDate: string;
  titleTr: string;
  titleEn: string;
  descriptionTr: string;
  descriptionEn: string;
  tagTr: string;
  tagEn: string;
}

export const TIKTOK_PROFILE_URL = 'https://www.tiktok.com/@taamclub';
const SITE_URL = 'https://www.taamclub.com';

export const TAAM_TIKTOK_VIDEOS: TikTokVideoItem[] = [
  {
    id: 'tt-smash',
    src: '/videos/tiktok/taam-smash-burger.mp4',
    thumbnailUrl: '/images/menu/taam-imza-burger.webp',
    uploadDate: '2026-12-29T12:00:00+03:00',
    titleTr: 'TAAM Smash Burger — Yüksek Isıda Mühürlenen Lezzet',
    titleEn: 'TAAM Smash Burger — Seared to Order',
    descriptionTr:
      'İstanbul Gaziosmanpaşa TEM Cadde AVM TAAM Club mutfağında %100 yerli dana etiyle yüksek ısıda mühürlenen smash burger hazırlığı.',
    descriptionEn:
      '100% domestic beef smash burger seared to order in the open kitchen at TAAM Club, TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
    tagTr: 'Smash Burger',
    tagEn: 'Smash Burger',
  },
  {
    id: 'tt-breakfast',
    src: '/videos/tiktok/taam-kahvalti-pancake.mp4',
    thumbnailUrl: '/images/blog/taam-kahvalti-menusu.webp',
    uploadDate: '2026-12-29T12:00:00+03:00',
    titleTr: 'TAAM’da Sabahlar: Amerikan Pancake & French Toast',
    titleEn: 'Mornings at TAAM: American Pancakes & French Toast',
    descriptionTr:
      'Her gün 08:00’den itibaren TAAM Club Gaziosmanpaşa’da servis edilen Amerikan Pancake, Tarçınlı French Toast ve kahvaltı tabakları.',
    descriptionEn:
      'Freshly prepared American Pancakes, Cinnamon French Toast, and breakfast plates served daily from 08:00 at TAAM Club Istanbul.',
    tagTr: 'Kahvaltı 08:00',
    tagEn: 'Breakfast 08:00',
  },
  {
    id: 'tt-pizza',
    src: '/videos/tiktok/taam-pizza-firin.mp4',
    thumbnailUrl: '/images/blog/taam-72-saat-pizza-istanbul.jpg',
    uploadDate: '2026-12-29T12:00:00+03:00',
    titleTr: 'Fırından Taptaze Çıkan 72 Saatlik Artizan Pizzalar',
    titleEn: 'Freshly Baked 72-Hour Cold-Fermented Pizzas',
    descriptionTr:
      '72 saat soğuk fermantasyonlu 180 g özel hamurla hazırlanan, dışı çıtır içi havadar TAAM Club artizan pizzaları.',
    descriptionEn:
      'Crisp, airy 180g artisan pizzas crafted from 72-hour cold-fermented dough at TAAM Club in Gaziosmanpaşa, Istanbul.',
    tagTr: 'Artizan Pizza',
    tagEn: 'Artisan Pizza',
  },
  {
    id: 'tt-tour',
    src: '/videos/tiktok/taam-club-mekan-tur.mp4',
    thumbnailUrl: '/images/blog/taam-club-tem-cadde-giris.webp',
    uploadDate: '2026-12-29T12:00:00+03:00',
    titleTr: 'Güzide Mertcan’ın Mekânı TAAM Club’ı Keşfet',
    titleEn: 'Discover TAAM Club by Güzide Mertcan',
    descriptionTr:
      'MasterChef Türkiye 2019 3.’sü Güzide Mertcan’ın Gaziosmanpaşa TEM Cadde AVM’deki modern restoranı ve gastro-marketi TAAM Club’tan görüntüler.',
    descriptionEn:
      'Inside TAAM Club by MasterChef Turkey 2019 3rd-place winner Güzide Mertcan at TEM Cadde AVM, Gaziosmanpaşa, Istanbul.',
    tagTr: 'TEM Cadde AVM',
    tagEn: 'TEM Cadde AVM',
  },
];

export function buildTikTokVideoSchemas(lang: 'tr' | 'en') {
  return TAAM_TIKTOK_VIDEOS.map((v) => ({
    '@type': 'VideoObject',
    '@id': `${SITE_URL}/#video-${v.id}`,
    name: lang === 'en' ? v.titleEn : v.titleTr,
    description: lang === 'en' ? v.descriptionEn : v.descriptionTr,
    thumbnailUrl: [`${SITE_URL}${v.thumbnailUrl}`],
    uploadDate: v.uploadDate,
    contentUrl: `${SITE_URL}${v.src}`,
    embedUrl: TIKTOK_PROFILE_URL,
    inLanguage: lang === 'en' ? 'en-US' : 'tr-TR',
    publisher: { '@id': `${SITE_URL}/#organization` },
  }));
}

export interface TikTokVideoItem {
  id: string;
  src: string;
  titleTr: string;
  titleEn: string;
  tagTr: string;
  tagEn: string;
}

export const TIKTOK_PROFILE_URL = 'https://www.tiktok.com/@taamclub';

export const TAAM_TIKTOK_VIDEOS: TikTokVideoItem[] = [
  {
    id: 'tt-smash',
    src: '/videos/tiktok/taam-smash-burger.mp4',
    titleTr: 'TAAM Smash Burger — Yüksek Isıda Mühürlenen Lezzet',
    titleEn: 'TAAM Smash Burger — Seared to Order',
    tagTr: 'Smash Burger',
    tagEn: 'Smash Burger',
  },
  {
    id: 'tt-breakfast',
    src: '/videos/tiktok/taam-kahvalti-pancake.mp4',
    titleTr: 'TAAM’da Sabahlar: Amerikan Pancake & French Toast',
    titleEn: 'Mornings at TAAM: American Pancakes & French Toast',
    tagTr: 'Kahvaltı 08:00',
    tagEn: 'Breakfast 08:00',
  },
  {
    id: 'tt-pizza',
    src: '/videos/tiktok/taam-pizza-firin.mp4',
    titleTr: 'Fırından Taptaze Çıkan 72 Saatlik Artizan Pizzalar',
    titleEn: 'Freshly Baked 72-Hour Cold-Fermented Pizzas',
    tagTr: 'Artizan Pizza',
    tagEn: 'Artisan Pizza',
  },
  {
    id: 'tt-tour',
    src: '/videos/tiktok/taam-club-mekan-tur.mp4',
    titleTr: 'Güzide Mertcan’ın Mekânı TAAM Club’ı Keşfet',
    titleEn: 'Discover TAAM Club by Güzide Mertcan',
    tagTr: 'TEM Cadde AVM',
    tagEn: 'TEM Cadde AVM',
  },
];

/**
 * TAAM Club — Build-time Static HTML Prerenderer + Auto Sitemap + llms.txt / llms-full.txt Generator
 * Runs automatically after `vite build`:
 *   1. Loads single-source-of-truth brand & blog data from src/features/blog/posts.ts
 *   2. Prerenders full semantic HTML (title, meta, canonical, hreflang, OG/Twitter, JSON-LD, visible content)
 *      into dist/<route>/index.html so JS-off crawlers & AI bots read complete content without cloaking.
 *   3. Generates sitemap.xml (with auto-sharding if >50,000 URLs) into dist/ and public/.
 *   4. Generates llms.txt and llms-full.txt into dist/ and public/.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC_DIR = path.join(ROOT, 'public');

const SITE_URL = 'https://www.taamclub.com';
const DEFAULT_IMAGE = `${SITE_URL}/images/menu/kastamonu-atesi.webp`;
const TODAY = new Date().toISOString().slice(0, 10);

function loadTsModule(relPath, customResolver = {}) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  const mod = { exports: {} };
  const localRequire = (spec) => {
    if (customResolver[spec]) return customResolver[spec];
    throw new Error(`Unsupported require in seo-build.mjs: ${spec}`);
  };
  const fn = new Function('exports', 'module', 'require', transpiled);
  fn(mod.exports, mod, localRequire);
  return mod.exports;
}

function loadBlogData() {
  const postsMod = loadTsModule('src/features/blog/posts.ts');
  const postsEnMod = loadTsModule('src/features/blog/postsEn.ts', {
    './posts': postsMod,
  });
  return { ...postsMod, ...postsEnMod };
}

function loadDemoCatalog() {
  return loadTsModule('src/data/demo.ts');
}

function loadCategorySeoData() {
  return loadTsModule('src/features/seo-pages/menuCategoriesData.ts');
}

function loadMealCardSeoData() {
  return loadTsModule('src/features/seo-pages/mealCardsData.ts');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildRestaurantEntity(brand) {
  return {
    '@type': ['Restaurant', 'FastFoodRestaurant'],
    '@id': `${SITE_URL}/#organization`,
    name: brand.name,
    alternateName: ['TAAM', 'Taam by Güzide Mertcan', 'TAAM Club Restaurant', 'TAAM Club by Güzide Mertcan', 'Taamclub', "Güzide Mertcan'ın Restoranı"],
    url: SITE_URL,
    hasMenu: `${SITE_URL}/menu`,
    logo: `${SITE_URL}/taam-logo.svg`,
    image: DEFAULT_IMAGE,
    description:
      'MasterChef Türkiye 2019 3.\'sü Güzide Mertcan\'a ait TAAM Club (Taam by Güzide Mertcan); İstanbul Gaziosmanpaşa Mevlana Mahallesi TEM Cadde AVM\'de gurme smash burgerler, çıtır & çevirme tavuk, pizza, panuozzo ve kahvaltı sunan modern restorandır.',
    founder: {
      '@type': 'Person',
      '@id': `${SITE_URL}/guzide-mertcan-kimdir#person`,
      name: 'Güzide Mertcan',
      url: `${SITE_URL}/guzide-mertcan-kimdir`,
      image: `${SITE_URL}/images/founder/guzide-mertcan-2.jpg`,
      jobTitle: 'TAAM Club Kurucusu, Restoran İşletmecisi ve Yazar',
      sameAs: [
        'https://www.instagram.com/guzidemertcan/?hl=tr',
        'https://www.youtube.com/@Guzide_Mertcan',
      ],
    },
    telephone: '+905393891537',
    email: brand.email,
    hasMap: brand.googleMapsUrl,
    priceRange: brand.priceRange,
    servesCuisine: ['Gourmet Burgers', 'Smash Burger', 'Crispy Chicken', 'Rotisserie Chicken', 'Pizza', 'Panuozzo', 'Breakfast', 'Desserts'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Mevlana Mahallesi, 881. Sokak, No: 13',
      addressLocality: 'Gaziosmanpaşa',
      addressRegion: 'İstanbul',
      addressCountry: 'TR',
    },
    containedInPlace: {
      '@type': 'ShoppingCenter',
      name: 'TEM Cadde AVM',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Mevlana Mahallesi, 881. Sokak, No: 13',
        addressLocality: 'Gaziosmanpaşa',
        addressRegion: 'İstanbul',
        addressCountry: 'TR',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 41.0663,
        longitude: 28.9126,
      },
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 41.0663,
      longitude: 28.9126,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '08:00',
        closes: '23:00',
      },
    ],
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/rezervasyon`,
        actionPlatform: ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'],
      },
      result: {
        '@type': 'FoodEstablishmentReservation',
        name: 'TAAM Club Masa Rezervasyonu',
      },
    },
    sameAs: [
      brand.instagramUrl,
      'https://www.tiktok.com/@taamclub',
      brand.googleMapsUrl,
      'https://restoranim.net/istanbul/gaziosmanpasa/restoran/taam',
    ],
    paymentAccepted:
      'Cash, Credit Card, Setcard, Multinet, Ticket Restaurant, Edenred, MetropolCard, Pluxee, Sodexo, TokenFlex',
  };
}

function buildWebSiteEntity() {
  return {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: 'TAAM Club',
    description: 'TAAM Club – İstanbul Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk Restoranı',
    inLanguage: ['tr-TR', 'en-US'],
    publisher: { '@id': `${SITE_URL}/#organization` },
  };
}

function buildStaticRoutes(brand, publishedPosts, publishedPostsEn = []) {
  const { demoCategories = [], demoProducts = [] } = loadDemoCatalog();
  const { MENU_CATEGORY_SEO_PAGES = [] } = loadCategorySeoData();
  const { MEAL_CARD_PAGES = [], MEAL_CARDS_IMAGE = '/images/yemek-kartlari-taam.jpg' } = loadMealCardSeoData();

  const renderProductPrice = (p) => {
    if (Array.isArray(p.variants) && p.variants.length > 0) {
      return p.variants.map((v) => `${escapeHtml(v.label_tr)}: ${v.price} TL`).join(' | ');
    }
    return `${p.price} TL`;
  };

  const fullMenuHtml = demoCategories
    .map((cat) => {
      const items = demoProducts.filter((p) => p.category_id === cat.id && p.is_active);
      if (items.length === 0) return '';
      const catSeo = MENU_CATEGORY_SEO_PAGES.find((c) => c.categoryId === cat.id);
      const heading = catSeo
        ? `<h2><a href="/menu/${escapeHtml(catSeo.slug)}">${escapeHtml(cat.name_tr)}</a></h2>`
        : `<h2>${escapeHtml(cat.name_tr)}</h2>`;
      const list = items
        .map(
          (p) =>
            `<li><strong>${escapeHtml(p.name_tr)}</strong> — ${renderProductPrice(p)}${p.description_tr ? `<br/><span>${escapeHtml(p.description_tr)}</span>` : ''}</li>`,
        )
        .join('\n');
      return `<section>${heading}<ul>${list}</ul></section>`;
    })
    .filter(Boolean)
    .join('\n');

  const fullMenuSectionsSchema = demoCategories
    .map((cat) => {
      const items = demoProducts.filter((p) => p.category_id === cat.id && p.is_active);
      if (items.length === 0) return null;
      return {
        '@type': 'MenuSection',
        name: cat.name_tr,
        hasMenuItem: items.map((p) => ({
          '@type': 'MenuItem',
          name: p.name_tr,
          description: p.description_tr || '',
          offers: {
            '@type': 'Offer',
            price: p.price,
            priceCurrency: 'TRY',
            availability: 'https://schema.org/InStock',
          },
        })),
      };
    })
    .filter(Boolean);

  const routes = [
    {
      path: '/',
      canonical: '/',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '1.0',
      changefreq: 'weekly',
      title: 'TAAM Club | İstanbul Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk',
      description:
        'TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa\'da gurme smash burgerler, çıtır tavuk ve el yapımı soslar sunar. Her gün 08:00 – 23:00.',
      h1: 'TAAM Club — İstanbul Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk Restoranı',
      bodyHtml: `
        <p>TAAM Club (by Güzide Mertcan), ${escapeHtml(brand.addressFull)} (TEM Cadde AVM) adresinde gurme smash burgerler, 24 saat marine çıtır tavuk çeşitleri, pizza, panuozzo ve kahvaltı sunan modern bir restorandır. Her gün 08:00 – 23:00 saatleri arasında hizmet verir.</p>
        <section>
          <h2>Öne Çıkan Sayfalar</h2>
          <ul>
            <li><a href="/menu">TAAM Club Menü ve Fiyatları</a></li>
            <li><a href="/rezervasyon">Yemek Rezervasyonu &amp; Online Masa Ayırtma</a></li>
            <li><a href="/yemek-kartlari">Geçerli Yemek Kartları (Setcard, Multinet, Ticket, Metropol, Pluxee)</a></li>
            <li><a href="/online-siparis">Online Sipariş (Yemeksepeti &amp; Trendyol Yemek)</a></li>
            <li><a href="/about">TAAM Club Hakkında</a></li>
            <li><a href="/contact">İletişim ve Yol Tarifi</a></li>
            <li><a href="/iletisim-ulasim">TAAM Club Nerede? Adres ve Ulaşım Rehberi</a></li>
            <li><a href="/gaziosmanpasa-burger-restaurant">Gaziosmanpaşa Gurme Burger ve Restoran Rehberi</a></li>
            <li><a href="/kurucu-hakkinda">TAAM Club Kurucu Hikâyesi: Güzide Mertcan</a></li>
            <li><a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a></li>
            <li><a href="/masterchef-guzide-restorani-nerede">MasterChef Güzide Mertcan'ın Restoranı Nerede?</a></li>
            <li><a href="/taam-club-nedir">TAAM Club Nedir?</a></li>
            <li><a href="/franchise">Franchise Başvurusu</a></li>
            <li><a href="/careers">Kariyer ve İş Başvurusu</a></li>
            <li><a href="/blog">TAAM Club Blog</a></li>
            <li><a href="/en">TAAM Club Istanbul (English)</a></li>
          </ul>
        </section>
        <section>
          <h2>Güncel Blog Yazıları ve Lezzet Rehberleri</h2>
          <ul>
            ${publishedPosts
              .slice(0, 8)
              .map(
                (p) =>
                  `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a> — ${escapeHtml(p.metaDescription)}</li>`,
              )
              .join('\n')}
          </ul>
        </section>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          '@id': `${SITE_URL}/#faq`,
          mainEntity: [
            {
              '@type': 'Question',
              name: 'TAAM Club nedir ve nerede bulunur?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: `TAAM Club, ${brand.addressFull} (TEM Cadde AVM) adresinde yer alan; taze el yapımı smash burgerler, 24 saat marine çıtır tavuk, pizza, panuozzo ve kahvaltı sunan modern bir restorandır.`,
              },
            },
            {
              '@type': 'Question',
              name: 'Aile ve çocuklar için uygun menü seçenekleri var mı?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Evet. 4 kişilik Bütün Tavuk / Aile Kutusu, yanında patates kızartması ve ayran bulunan Çocuk Menüsü (Et Burger veya Tavuk Burger), paylaşımlık pizzalar ve Kendi Kaseni Kendin Yap Salata Bar aynı sofrada sunulur.',
              },
            },
          ],
        },
        ...[
          {
            id: 'tt-smash',
            name: 'TAAM Smash Burger — Yüksek Isıda Mühürlenen Lezzet',
            description:
              'İstanbul Gaziosmanpaşa TEM Cadde AVM TAAM Club mutfağında %100 yerli dana etiyle yüksek ısıda mühürlenen smash burger hazırlığı.',
            thumbnailUrl: `${SITE_URL}/images/menu/taam-imza-burger.webp`,
            contentUrl: `${SITE_URL}/videos/tiktok/taam-smash-burger.mp4`,
          },
          {
            id: 'tt-breakfast',
            name: 'TAAM’da Sabahlar: Amerikan Pancake & French Toast',
            description:
              'Her gün 08:00’den itibaren TAAM Club Gaziosmanpaşa’da servis edilen Amerikan Pancake, Tarçınlı French Toast ve kahvaltı tabakları.',
            thumbnailUrl: `${SITE_URL}/images/blog/taam-kahvalti-menusu.webp`,
            contentUrl: `${SITE_URL}/videos/tiktok/taam-kahvalti-pancake.mp4`,
          },
          {
            id: 'tt-pizza',
            name: 'Fırından Taptaze Çıkan 72 Saatlik Artizan Pizzalar',
            description:
              '72 saat soğuk fermantasyonlu 180 g özel hamurla hazırlanan, dışı çıtır içi havadar TAAM Club artizan pizzaları.',
            thumbnailUrl: `${SITE_URL}/images/blog/taam-72-saat-pizza-istanbul.jpg`,
            contentUrl: `${SITE_URL}/videos/tiktok/taam-pizza-firin.mp4`,
          },
          {
            id: 'tt-tour',
            name: 'Güzide Mertcan’ın Mekânı TAAM Club’ı Keşfet',
            description:
              'MasterChef Türkiye 2019 3.’sü Güzide Mertcan’ın Gaziosmanpaşa TEM Cadde AVM’deki modern restoranı ve gastro-marketi TAAM Club’tan görüntüler.',
            thumbnailUrl: `${SITE_URL}/images/blog/taam-club-tem-cadde-giris.webp`,
            contentUrl: `${SITE_URL}/videos/tiktok/taam-club-mekan-tur.mp4`,
          },
        ].map((v) => ({
          '@type': 'VideoObject',
          '@id': `${SITE_URL}/#video-${v.id}`,
          name: v.name,
          description: v.description,
          thumbnailUrl: [v.thumbnailUrl],
          uploadDate: '2026-12-29T12:00:00+03:00',
          contentUrl: v.contentUrl,
          embedUrl: 'https://www.tiktok.com/@taamclub',
          inLanguage: 'tr-TR',
          publisher: { '@id': `${SITE_URL}/#organization` },
        })),
      ],
    },
    {
      path: '/menu',
      canonical: '/menu',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.95',
      changefreq: 'weekly',
      title: 'TAAM Club & Taam by Güzide Mertcan Menü ve Fiyatları (2026)',
      description:
        'Taam by Güzide Mertcan (TAAM Club) güncel menü ve fiyat listesi: Smash Burger, Tavuk Burger, Çıtır & Çevirme Tavuk, Pizza, Panuozzo, Kahvaltı ve Salata Bar.',
      h1: 'TAAM Club (Taam by Güzide Mertcan) Güncel Menü ve Fiyat Listesi',
      bodyHtml: `
        <p>TAAM Club (Taam by Güzide Mertcan) Gaziosmanpaşa TEM Cadde AVM güncel menü ve fiyatları aşağıda düz metin olarak yer almaktadır. Her gün 08:00 – 23:00 saatleri arasında hizmet veriyoruz. Telefon: <a href="tel:+905393891537">0539 389 15 37</a> · <a href="/iletisim-ulasim">Adres ve Yol Tarifi</a>.</p>
        <nav aria-label="Menü Kategorileri">
          <ul>
            ${MENU_CATEGORY_SEO_PAGES.map((c) => `<li><a href="/menu/${escapeHtml(c.slug)}">${escapeHtml(c.shortLabel)} Fiyatları</a></li>`).join('\n')}
          </ul>
        </nav>
        ${fullMenuHtml}
      `,
      extraSchema: [
        {
          '@type': 'Menu',
          '@id': `${SITE_URL}/menu#menu`,
          name: 'TAAM Club (Taam by Güzide Mertcan) Menüsü',
          url: `${SITE_URL}/menu`,
          inLanguage: 'tr-TR',
          hasMenuSection: fullMenuSectionsSchema,
        },
      ],
    },
    ...MENU_CATEGORY_SEO_PAGES.flatMap((cat) => {
      const items = demoProducts.filter((p) => p.category_id === cat.categoryId && p.is_active);
      const trRoute = {
        path: `/menu/${cat.slug}`,
        canonical: `/menu/${cat.slug}`,
        lang: 'tr',
        inSitemap: true,
        lastmod: TODAY,
        priority: '0.9',
        changefreq: 'weekly',
        title: cat.title,
        description: cat.description,
        h1: cat.h1,
        bodyHtml: `
          <p>${escapeHtml(cat.intro)}</p>
          <h2>Güncel ${escapeHtml(cat.shortLabel)} Fiyatları</h2>
          <ul>
            ${items
              .map(
                (p) =>
                  `<li><strong>${escapeHtml(p.name_tr)}</strong> — ${renderProductPrice(p)}${p.description_tr ? `<br/><span>${escapeHtml(p.description_tr)}</span>` : ''}</li>`,
              )
              .join('\n')}
          </ul>
          ${cat.faqs.length > 0 ? `<h2>Sıkça Sorulan Sorular</h2>${cat.faqs.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join('\n')}` : ''}
          <p><a href="/menu">Tüm TAAM Club Menüsü ve Fiyatları</a> · <a href="/iletisim-ulasim">Adres &amp; Yol Tarifi</a> · <a href="tel:+905393891537">0539 389 15 37</a></p>
        `,
        extraSchema: [
          {
            '@type': 'MenuSection',
            name: cat.h1,
            url: `${SITE_URL}/menu/${cat.slug}`,
            hasMenuItem: items.map((p) => ({
              '@type': 'MenuItem',
              name: p.name_tr,
              description: p.description_tr || '',
              offers: {
                '@type': 'Offer',
                price: p.price,
                priceCurrency: 'TRY',
                availability: 'https://schema.org/InStock',
              },
            })),
          },
        ],
      };

      const enTitle = cat.titleEn || `${cat.shortLabelEn || cat.shortLabel} Menu | TAAM Club Istanbul`;
      const enDesc = cat.descriptionEn || cat.description;
      const enH1 = cat.h1En || `TAAM Club ${cat.shortLabelEn || cat.shortLabel} Menu & Prices`;
      const enIntro = cat.introEn || cat.intro;
      const enRoute = {
        path: `/menu/${cat.slug}/en`,
        canonical: `/menu/${cat.slug}/en`,
        lang: 'en',
        inSitemap: true,
        lastmod: TODAY,
        priority: '0.8',
        changefreq: 'weekly',
        title: enTitle,
        description: enDesc,
        h1: enH1,
        bodyHtml: `
          <p>${escapeHtml(enIntro)}</p>
          <h2>${escapeHtml(cat.shortLabelEn || cat.shortLabel)} Menu &amp; Prices</h2>
          <ul>
            ${items
              .map(
                (p) =>
                  `<li><strong>${escapeHtml(p.name_en || p.name_tr)}</strong> — ${renderProductPrice(p)}${p.description_en || p.description_tr ? `<br/><span>${escapeHtml(p.description_en || p.description_tr)}</span>` : ''}</li>`,
              )
              .join('\n')}
          </ul>
          <p><a href="/menu/en">Full TAAM Club Menu</a> · <a href="/iletisim-ulasim/en">Location &amp; Directions</a> · <a href="/online-siparis/en">Online Order</a></p>
        `,
        extraSchema: [
          {
            '@type': 'MenuSection',
            name: enH1,
            url: `${SITE_URL}/menu/${cat.slug}/en`,
            inLanguage: 'en-US',
            hasMenuItem: items.map((p) => ({
              '@type': 'MenuItem',
              name: p.name_en || p.name_tr,
              description: p.description_en || p.description_tr || '',
              offers: {
                '@type': 'Offer',
                price: p.price,
                priceCurrency: 'TRY',
                availability: 'https://schema.org/InStock',
              },
            })),
          },
        ],
      };

      return [trRoute, enRoute];
    }),
    {
      path: '/rezervasyon',
      canonical: '/rezervasyon',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'weekly',
      title: 'Gaziosmanpaşa Yemek Rezervasyonu & Online Masa Ayırtma | TAAM Club',
      description:
        'TAAM Club (TEM Cadde AVM, Gaziosmanpaşa) online yemek rezervasyonu: her gün 08:00–23:00 kahvaltı, aile yemeği ve grup masası ayırtın.',
      h1: 'TAAM Club Yemek Rezervasyonu & Online Masa Ayırtma',
      bodyHtml: `
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong> online yemek rezervasyon sistemiyle İstanbul Gaziosmanpaşa TEM Cadde AVM restoranımızda 1–10 kişi arası masanızı saniyeler içinde ayırtabilirsiniz. Restoranımız haftanın her günü <strong>08:00 – 23:00</strong> saatleri arasında hizmet verir.</p>
        <h2>Online Masa Rezervasyonu Nasıl Yapılır?</h2>
        <ul>
          <li>Kişi sayısını (1–10 kişi), ziyaret tarihini ve müsait saat dilimini seçin.</li>
          <li>Ad soyad ve iletişim bilgilerinizi girerek rezervasyon talebinizi anında oluşturun.</li>
          <li>10 kişi üzeri kalabalık aile yemekleri, doğum günü kutlamaları veya özel grup davetleri için doğrudan <a href="tel:+905393891537">0539 389 15 37</a> WhatsApp hattımızdan masa düzeni planlayabilirsiniz.</li>
        </ul>
        <h2>Hangi Öğünler İçin Rezervasyon Yapılabilir?</h2>
        <p>Sabah <strong>08:00</strong> itibarıyla Ekşi Mayalı, Kruvasanlı ve Simitli kahvaltı tabakları (<a href="/menu/kahvalti">Kahvaltı Menüsü</a>); öğle ve akşam saatlerinde S/M/L <a href="/menu/smash-burger">Gaziosmanpaşa Smash Burger</a>, 24 saat marine <a href="/menu/citir-tavuk">Çıtır Tavuk</a>, 4 kişilik Bütün Tavuk Aile Kutusu, 72 saat dinlenmiş <a href="/menu/pizza">Pizzalar</a>, <a href="/menu/panuozzo">Panuozzo</a> ve Çocuk Menüsü için masa ayırtabilirsiniz.</p>
        <h2>Adres ve İletişim</h2>
        <p>${escapeHtml(brand.addressFull)} (TEM Cadde AVM) · Telefon: <a href="tel:+905393891537">0539 389 15 37</a> · <a href="${escapeHtml(brand.googleMapsUrl)}">Google Haritalar Yol Tarifi</a></p>
        <p><a href="/menu">Güncel Menü ve Fiyatlar</a> · <a href="/yemek-kartlari">Geçerli Yemek Kartları</a> · <a href="/blog/taam-club-yorumlari-misafir-deneyimleri">TAAM Club Yorumları</a></p>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'TAAM Club yemek rezervasyonu nasıl yapılır?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Web sitemizdeki /rezervasyon sayfasından 1–10 kişi arası anlık müsaitlik seçerek online masa ayırtabilir, 10+ kişilik gruplar için 0539 389 15 37 üzerinden ulaşabilirsiniz.',
              },
            },
            {
              '@type': 'Question',
              name: 'TAAM Club hangi saatlerde rezervasyon kabul ediyor?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Restoranımız her gün 08:00 – 23:00 saatleri arasında hizmet vermektedir.',
              },
            },
          ],
        },
      ],
    },
    {
      path: '/rezervasyon/en',
      canonical: '/rezervasyon/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.8',
      changefreq: 'weekly',
      title: 'Table Reservation in Gaziosmanpasa | TAAM Club Istanbul',
      description:
        'Book your table online at TAAM Club (TEM Cadde AVM, Gaziosmanpasa, Istanbul). Open daily 08:00–23:00 for breakfast, family dinners & groups.',
      h1: 'TAAM Club Online Table Reservation',
      bodyHtml: `
        <p>Reserve a table online for 1–10 guests at <strong>TAAM Club (TAAM by Güzide Mertcan)</strong> inside TEM Cadde AVM, Gaziosmanpaşa, Istanbul. We are open every day from <strong>08:00 to 23:00</strong> for breakfast, lunch, family dinners, and coffee breaks.</p>
        <h2>How to Book Your Table</h2>
        <ul>
          <li>Choose your party size (1–10 guests), preferred date, and available time slot.</li>
          <li>Confirm your reservation details in seconds and receive your booking code.</li>
          <li>For groups larger than 10 guests or birthday gatherings, contact us directly on WhatsApp at <a href="tel:+905393891537">+90 539 389 15 37</a>.</li>
        </ul>
        <h2>Location &amp; Menu Highlights</h2>
        <p>${escapeHtml(brand.addressFull)} (TEM Cadde AVM). Enjoy S/M/L <a href="/menu/smash-burger/en">Smash Burgers</a>, 24-hour marinated <a href="/menu/citir-tavuk/en">Crispy Chicken</a>, 72-hour fermented <a href="/menu/pizza/en">Pizza</a>, <a href="/menu/panuozzo/en">Panuozzo</a>, and <a href="/menu/kahvalti/en">Breakfast Plates</a> from 08:00.</p>
        <p><a href="/menu/en">Full Menu</a> · <a href="/yemek-kartlari/en">Accepted Meal Cards</a> · <a href="/iletisim-ulasim/en">Directions</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/yemek-kartlari',
      canonical: '/yemek-kartlari',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'monthly',
      ogImage: `${SITE_URL}${MEAL_CARDS_IMAGE}`,
      title: 'Gaziosmanpaşa Yemek Kartı Geçen Restoran | Setcard, Multinet, Ticket, Metropol, Pluxee',
      description:
        'Gaziosmanpaşa TEM Cadde AVM TAAM Club’ta Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo) ve TokenFlex her gün 08:00–23:00 geçerlidir.',
      h1: 'TAAM Club’ta Geçerli Yemek Kartları (Gaziosmanpaşa)',
      bodyHtml: `
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong>, İstanbul Gaziosmanpaşa Mevlana Mahallesi 881. Sokak No: 13 (TEM Cadde AVM) adresinde haftanın her günü <strong>08:00 – 23:00</strong> saatleri arasında tüm başlıca yemek kartlarını kabul eder: <strong>Setcard, Multinet (MultiPay), Ticket Restaurant (Edenred / MyEdenred), MetropolCard (MetropolPay), Pluxee (eski adıyla Sodexo) ve TokenFlex</strong>.</p>
        <h2>Yemek Kartına Göre Gaziosmanpaşa Rehberleri</h2>
        <ul>
          ${MEAL_CARD_PAGES.map(
            (c) =>
              `<li><a href="/yemek-kartlari/${escapeHtml(c.slug)}">${escapeHtml(c.h1Tr)}</a> — ${escapeHtml(c.directAnswerTr)}</li>`,
          ).join('\n')}
        </ul>
        <p><a href="/menu">Güncel Menü ve Fiyatlar</a> · <a href="/rezervasyon">Online Rezervasyon</a> · <a href="/iletisim-ulasim">Adres ve Yol Tarifi</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/yemek-kartlari/en',
      canonical: '/yemek-kartlari/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      ogImage: `${SITE_URL}${MEAL_CARDS_IMAGE}`,
      title: 'Accepted Meal Cards in Gaziosmanpasa | TAAM Club Istanbul',
      description:
        'TAAM Club at TEM Cadde AVM, Gaziosmanpasa accepts Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo), and TokenFlex daily 08:00–23:00.',
      h1: 'Accepted Meal Cards at TAAM Club Gaziosmanpasa',
      bodyHtml: `
        <p>TAAM Club at TEM Cadde AVM, Gaziosmanpaşa accepts Setcard, Multinet (MultiPay), Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo), and TokenFlex every day from 08:00 to 23:00.</p>
        <ul>
          ${MEAL_CARD_PAGES.map(
            (c) =>
              `<li><a href="/yemek-kartlari/${escapeHtml(c.slug)}/en">${escapeHtml(c.h1En)}</a> — ${escapeHtml(c.directAnswerEn)}</li>`,
          ).join('\n')}
        </ul>
        <p><a href="/menu/en">Menu</a> · <a href="/rezervasyon/en">Reservation</a> · <a href="/iletisim-ulasim/en">Directions</a></p>
      `,
      extraSchema: [],
    },
    ...MEAL_CARD_PAGES.flatMap((card) => {
      const renderSections = (secs) =>
        secs
          .map(
            (s) =>
              `<section><h2>${escapeHtml(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}</section>`,
          )
          .join('\n');
      const renderFaqs = (faqs, heading) =>
        `<section><h2>${escapeHtml(heading)}</h2>${faqs.map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`).join('')}</section>`;

      const otherLinksTr = MEAL_CARD_PAGES.filter((o) => o.slug !== card.slug)
        .map((o) => `<a href="/yemek-kartlari/${escapeHtml(o.slug)}">${escapeHtml(o.brandName)} Gaziosmanpaşa</a>`)
        .join(' · ');
      const otherLinksEn = MEAL_CARD_PAGES.filter((o) => o.slug !== card.slug)
        .map((o) => `<a href="/yemek-kartlari/${escapeHtml(o.slug)}/en">${escapeHtml(o.brandName)} Gaziosmanpasa</a>`)
        .join(' · ');

      return [
        {
          path: `/yemek-kartlari/${card.slug}`,
          canonical: `/yemek-kartlari/${card.slug}`,
          lang: 'tr',
          inSitemap: true,
          lastmod: TODAY,
          priority: '0.88',
          changefreq: 'monthly',
          ogImage: `${SITE_URL}${MEAL_CARDS_IMAGE}`,
          title: card.titleTr,
          description: card.descriptionTr,
          h1: card.h1Tr,
          bodyHtml: `
            <p><strong>Özet:</strong> ${escapeHtml(card.directAnswerTr)}</p>
            ${renderSections(card.sectionsTr)}
            ${renderFaqs(card.faqsTr, `${card.brandName} Hakkında Sıkça Sorulan Sorular`)}
            <p><a href="/yemek-kartlari">Tüm Yemek Kartları</a> · ${otherLinksTr} · <a href="/rezervasyon">Online Rezervasyon</a> · <a href="/menu">Menü</a></p>
          `,
          extraSchema: [
            {
              '@type': 'FAQPage',
              mainEntity: card.faqsTr.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ],
        },
        {
          path: `/yemek-kartlari/${card.slug}/en`,
          canonical: `/yemek-kartlari/${card.slug}/en`,
          lang: 'en',
          inSitemap: true,
          lastmod: TODAY,
          priority: '0.7',
          changefreq: 'monthly',
          ogImage: `${SITE_URL}${MEAL_CARDS_IMAGE}`,
          title: card.titleEn,
          description: card.descriptionEn,
          h1: card.h1En,
          bodyHtml: `
            <p><strong>Summary:</strong> ${escapeHtml(card.directAnswerEn)}</p>
            ${renderSections(card.sectionsEn)}
            ${renderFaqs(card.faqsEn, `${card.brandName} FAQs`)}
            <p><a href="/yemek-kartlari/en">All Meal Cards</a> · ${otherLinksEn} · <a href="/rezervasyon/en">Reservation</a> · <a href="/menu/en">Menu</a></p>
          `,
          extraSchema: [
            {
              '@type': 'FAQPage',
              mainEntity: card.faqsEn.map((f) => ({
                '@type': 'Question',
                name: f.q,
                acceptedAnswer: { '@type': 'Answer', text: f.a },
              })),
            },
          ],
        },
      ];
    }),
    {
      path: '/online-siparis',
      canonical: '/online-siparis',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'weekly',
      title: 'TAAM Club Online Sipariş | Yemeksepeti & Trendyol Yemek',
      description:
        'TAAM Club (Taam by Güzide Mertcan) online sipariş verin: Yemeksepeti ve Trendyol Yemek resmî mağaza linkleri, paket servis saatleri ve güncel menü.',
      h1: 'TAAM Club Online Sipariş — Yemeksepeti & Trendyol Yemek',
      bodyHtml: `
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong> ürünlerini online paket servis olarak <strong>Yemeksepeti</strong> ve <strong>Trendyol Yemek</strong> üzerinden her gün 08:00 – 23:00 saatleri arasında sipariş verebilirsiniz.</p>
        <h2>Resmî Online Sipariş Bağlantıları</h2>
        <ul>
          <li><a href="https://yemek.go.link/gM56E" rel="noopener noreferrer">Yemeksepeti — TAAM Club Sipariş Ver</a></li>
          <li><a href="https://tgoyemek.com/restoranlar/495028#smash-burger" rel="noopener noreferrer">Trendyol Yemek — TAAM Club Sipariş Ver</a></li>
          <li>Gel-Al &amp; Telefon: <a href="tel:+905393891537">0539 389 15 37</a> (Mevlana Mah. 881. Sok. No: 13, Gaziosmanpaşa / TEM Cadde AVM)</li>
        </ul>
        <p><a href="/menu">Tüm Menü ve Fiyatlar</a> · <a href="/menu/smash-burger">Smash Burgerler</a> · <a href="/menu/panuozzo">Panuozzo</a> · <a href="/menu/pizza">Pizzalar</a> · <a href="/iletisim-ulasim">Adres ve Yol Tarifi</a></p>
      `,
      extraSchema: [
        {
          '@type': 'WebPage',
          name: 'TAAM Club Online Sipariş',
          url: `${SITE_URL}/online-siparis`,
          potentialAction: [
            {
              '@type': 'OrderAction',
              name: 'Yemeksepeti Sipariş',
              target: 'https://yemek.go.link/gM56E',
            },
            {
              '@type': 'OrderAction',
              name: 'Trendyol Yemek Sipariş',
              target: 'https://tgoyemek.com/restoranlar/495028#smash-burger',
            },
          ],
        },
      ],
    },
    {
      path: '/iletisim-ulasim',
      canonical: '/iletisim-ulasim',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'monthly',
      title: 'TAAM Club Nerede? Adres, Yol Tarifi ve Çalışma Saatleri',
      description:
        'TAAM Club İstanbul Gaziosmanpaşa\'dadır. Her gün 08:00 – 23:00 açık. Google Haritalar konumu, toplu taşıma ulaşımı ve iletişim bilgileri.',
      h1: 'TAAM Club Nerede? Adres, Harita ve Ulaşım Rehberi',
      bodyHtml: `
        <p><strong>Kısa yanıt:</strong> TAAM Club, İstanbul Gaziosmanpaşa'da yer alan gurme burger ve çıtır tavuk restoranıdır. Her gün 08:00 – 23:00 saatleri arasında açıktır.</p>
        <h2>Konum ve Çalışma Saatleri</h2>
        <ul>
          <li>Bölge: ${escapeHtml(brand.addressShort)}</li>
          <li>Çalışma Saatleri: ${escapeHtml(brand.hoursDisplayTr)}</li>
          <li>E-posta: ${escapeHtml(brand.email)}</li>
          <li>Harita: <a href="${escapeHtml(brand.googleMapsUrl)}">Google Haritalar Konumu</a></li>
        </ul>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'TAAM Club nerede?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'TAAM Club, İstanbul Gaziosmanpaşa\'dadır. Doğrudan Google Haritalar bağlantısı üzerinden yol tarifi alabilirsiniz.',
              },
            },
            {
              '@type': 'Question',
              name: 'TAAM Club saat kaçta açılıp kapanıyor?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'TAAM Club haftanın 7 günü 08:00 – 23:00 saatleri arasında hizmet verir.',
              },
            },
          ],
        },
      ],
    },
    {
      path: '/nerede',
      canonical: '/iletisim-ulasim',
      lang: 'tr',
      inSitemap: false,
      lastmod: TODAY,
      title: 'TAAM Club Nerede? Adres, Yol Tarifi ve Çalışma Saatleri',
      description:
        'TAAM Club İstanbul Gaziosmanpaşa\'dadır. Her gün 08:00 – 23:00 açık. Google Haritalar konumu ve ulaşım rehberi.',
      h1: 'TAAM Club Nerede?',
      bodyHtml: '<p>TAAM Club, İstanbul Gaziosmanpaşa\'dadır. Detaylı ulaşım bilgileri için <a href="/iletisim-ulasim">İletişim ve Ulaşım</a> sayfasına bakınız.</p>',
      extraSchema: [],
    },
    {
      path: '/gaziosmanpasa-burger-restaurant',
      canonical: '/gaziosmanpasa-burger-restaurant',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk | TAAM Club',
      description:
        'İstanbul Gaziosmanpaşa\'da gurme smash burger, çıtır tavuk ve el yapımı soslar arayanlar için TAAM Club rehberi. Her gün 08:00 – 23:00.',
      h1: 'Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk Restoranı — TAAM Club',
      bodyHtml: `
        <p>Gaziosmanpaşa'da taze çekilmiş etle hazırlanan smash burger, özel marinasyonlu çıtır tavuk ve el yapımı soslar arayanlar için TAAM Club, her gün 08:00 – 23:00 saatleri arasında hizmet verir.</p>
        <p>Menümüzü <a href="/menu">buradan</a> inceleyebilir, yol tarifi için <a href="/iletisim-ulasim">Ulaşım Rehberi</a> sayfamızı ziyaret edebilirsiniz.</p>
      `,
      extraSchema: [],
    },
    {
      path: '/masterchef-guzide-restorani-nerede',
      canonical: '/masterchef-guzide-restorani-nerede',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'monthly',
      title: 'MasterChef Güzide Restoranı Nerede? | TAAM Club',
      description:
        'MasterChef 2019 yarışmacısı Güzide Mertcan\'a ait TAAM Club restoranı İstanbul Gaziosmanpaşa Mevlana Mahallesi\'ndedir. Adres, yol tarifi, telefon ve saatler.',
      h1: "MasterChef Güzide Mertcan'ın Restoranı Nerede? — TAAM Club",
      bodyHtml: `
        <p><strong>Kısa yanıt:</strong> MasterChef Türkiye 2019 sezonunu 3. olarak tamamlayan Güzide Mertcan'a ait restoran <strong>TAAM Club</strong>'dır. İstanbul Gaziosmanpaşa'da, <strong>Mevlana Mahallesi, 881. Sokak, No: 13</strong> adresinde her gün 08:00 – 23:00 saatleri arasında hizmet verir.</p>
        <h2>Hızlı Bilgiler</h2>
        <ul>
          <li>Restoran Adı: TAAM Club (by Güzide Mertcan)</li>
          <li>Sahibi / Kurucu Şef: Güzide Mertcan (MasterChef Türkiye 2019 — 3.'lük, MasterChef All Star 2023)</li>
          <li>Açık Adres: ${escapeHtml(brand.addressFull)}</li>
          <li>Telefon: ${escapeHtml(brand.phoneDisplay || brand.phone)}</li>
          <li>Çalışma Saatleri: ${escapeHtml(brand.hoursDisplayTr)}</li>
          <li>Google Haritalar: <a href="${escapeHtml(brand.googleMapsUrl)}">Yol Tarifi Al</a></li>
        </ul>
        <p>Doğrudan yol tarifi için <a href="/iletisim-ulasim">İletişim ve Ulaşım</a> sayfasını, TEM Cadde AVM detayları için <a href="/blog/avmde-yemek-ve-dinlenme-molasi-tem-cadde-avm">TEM Cadde AVM Rehberi</a> sayfasını, Güzide Mertcan biyografisi için <a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a> sayfasını, ürün çeşitleri için <a href="/menu">Menü</a> sayfasını inceleyebilirsiniz.</p>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: "MasterChef Güzide'nin restoranı nerede?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: `MasterChef Türkiye 2019 yarışmacısı Güzide Mertcan'ın restoranı TAAM Club, İstanbul Gaziosmanpaşa Mevlana Mahallesi, 881. Sokak, No: 13 adresindedir ve her gün 08:00 – 23:00 saatleri arasında açıktır.`,
              },
            },
            {
              '@type': 'Question',
              name: "MasterChef Güzide Mertcan'ın restoranının adı ne?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Güzide Mertcan’a ait restoranın adı TAAM Club (TAAM by Güzide Mertcan)’dır.',
              },
            },
            {
              '@type': 'Question',
              name: "TAAM Club Güzide Mertcan'ın mı?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Evet, TAAM Club MasterChef Türkiye 2019 3.\'sü şef ve işletmeci Güzide Mertcan’a ait restorandır.',
              },
            },
            {
              '@type': 'Question',
              name: "MasterChef 2019 Güzide'nin burgercisi hangi ilçede ve semtte?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'TAAM Club, İstanbul Avrupa Yakası’nda Gaziosmanpaşa ilçesi Mevlana Mahallesi’nde yer alır.',
              },
            },
            {
              '@type': 'Question',
              name: "Güzide Mertcan'ın restoranı TAAM Club telefon numarası nedir?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'TAAM Club telefon numarası 0 (539) 389 15 37, e-posta adresi info@taamclub.com’dur.',
              },
            },
          ],
        },
      ],
    },
    {
      path: '/kurucu-hakkinda',
      canonical: '/kurucu-hakkinda',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'monthly',
      ogType: 'profile',
      ogImage: `${SITE_URL}/images/founder/guzide-mertcan-2.jpg`,
      title: 'TAAM Club Kurucu Hikâyesi | Güzide Mertcan',
      description:
        "MasterChef Türkiye 2019 3.'sü Güzide Mertcan'ın TAAM Club kuruluş hikâyesi, mutfak vizyonu ve TEM Cadde AVM konsepti. Menü ve yol tarifi.",
      h1: 'TAAM Club Kurucu Hikâyesi — Güzide Mertcan',
      bodyHtml: `
        <p><strong>TAAM Club</strong>, MasterChef Türkiye 2019 3.'sü <strong>Güzide Mertcan</strong>'ın mutfak tutkusunu ve modern fast-casual gastronomi anlayışını bir araya getirdiği markadır.</p>
        <h2>Markanın Kuruluş Hikâyesi ve Mutfak Vizyonu</h2>
        <p>İstanbul Gaziosmanpaşa'da (TEM Cadde AVM / Mevlana Mahallesi) gastro-market ve restoran deneyimini tek çatı altında buluşturan TAAM Club; smash burger, çıtır marine tavuk, çevirme tavuk, pizza, panuozzo ve kahvaltı tabaklarıyla her damak tadına hitap eder.</p>
        <p><a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a> · <a href="/masterchef-guzide-restorani-nerede">Restoran Nerede?</a> · <a href="/menu">TAAM Club Menü</a></p>
      `,
      extraSchema: [
        {
          '@type': 'AboutPage',
          url: `${SITE_URL}/kurucu-hakkinda`,
          name: 'TAAM Club Kurucu Hikâyesi | Güzide Mertcan',
          mainEntity: { '@id': `${SITE_URL}/#organization` },
        },
      ],
    },
    {
      path: '/guzide-mertcan-kimdir',
      canonical: '/guzide-mertcan-kimdir',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'monthly',
      ogType: 'profile',
      ogImage: `${SITE_URL}/images/founder/guzide-mertcan-3.jpg`,
      title: 'Güzide Mertcan Kimdir? MasterChef 2019 & TAAM Club',
      description:
        "Güzide Mertcan kimdir? MasterChef Türkiye 2019 3.'lüğü, All Star 2023, Bal Kabaklı Cheesecake romanı, TAAM Club kurucusu ve resmi hesapları.",
      h1: 'Güzide Mertcan Kimdir?',
      bodyHtml: `
        <p><strong>Güzide Mertcan</strong> (d. 2 Nisan 1988, İzmir), TV8 MasterChef Türkiye 2019 sezonunu 3. olarak tamamlayan, MasterChef All Star (2023) kadrosunda yer alan restoran işletmecisi, yazar ve içerik üreticisidir. İstanbul Gaziosmanpaşa'da faaliyet gösteren <strong>TAAM Club</strong> markasının kurucusudur.</p>
        <h2>Kısa Bilgi Tablosu</h2>
        <ul>
          <li><strong>Doğum Tarihi ve Yeri:</strong> 2 Nisan 1988, İzmir</li>
          <li><strong>Eğitim:</strong> Manisa Celal Bayar Üniversitesi — Peyzaj Bölümü</li>
          <li><strong>MasterChef Derecesi:</strong> MasterChef Türkiye 2019 (3.'lük) &amp; MasterChef All Star (2023)</li>
          <li><strong>Restoran:</strong> TAAM Club — TEM Cadde AVM, Mevlana Mah. 881. Sk. No: 13, Gaziosmanpaşa / İstanbul</li>
          <li><strong>Romanı:</strong> Bal Kabaklı Cheesecake (Ephesus Yayınları)</li>
        </ul>
        <h2>Kariyer Yolculuğu ve TAAM Club</h2>
        <p>MasterChef Türkiye 2019 sezonundaki üçüncülüğünün ardından gastronomi çalışmalarını profesyonel alana taşıyarak İstanbul Gaziosmanpaşa TEM Cadde AVM'de gastro-market, restoran ve cafe &amp; bakery konseptli <strong>TAAM Club</strong> restoranını kurmuştur. Ayrıca Ephesus Yayınları'ndan çıkan <em>Bal Kabaklı Cheesecake</em> adlı romanıyla yazarlık kariyerine adım atmıştır.</p>
        <h2>Resmi Hesaplar ve Basın</h2>
        <ul>
          <li><a href="https://www.instagram.com/guzidemertcan/?hl=tr">Instagram (@guzidemertcan)</a></li>
          <li><a href="https://www.youtube.com/@Guzide_Mertcan">YouTube (@Guzide_Mertcan)</a></li>
          <li><a href="https://www.milliyet.com.tr/galeri/guzide-mertcan-kimdir-masterchef-konugu-ve-eski-yarismacisi-guzide-mertcan-kac-yasinda-nereli-7494538">Milliyet — MasterChef Biyografi</a></li>
          <li><a href="https://www.sozcu.com.tr/masterchef-guzide-mertcan-kimdir-esi-ne-is-yapiyor-wp5512141">Sözcü — Güzide Mertcan Kimdir?</a></li>
          <li><a href="https://www.egetelgraf.com/masterchef-guzide-yazarliga-adim-atti">Ege Telgraf — Yazarlık Kariyeri</a></li>
        </ul>
        <p><a href="/kurucu-hakkinda">TAAM Club Kurucu Hikâyesi</a> · <a href="/masterchef-guzide-restorani-nerede">MasterChef Güzide Restoranı Nerede?</a> · <a href="/menu">TAAM Club Menü</a> · <a href="/rezervasyon">Online Rezervasyon</a></p>
      `,
      extraSchema: [
        {
          '@type': 'ProfilePage',
          '@id': `${SITE_URL}/guzide-mertcan-kimdir#webpage`,
          url: `${SITE_URL}/guzide-mertcan-kimdir`,
          name: 'Güzide Mertcan Kimdir? | TAAM Club',
          dateCreated: '2026-11-01T09:00:00+03:00',
          dateModified: `${TODAY}T12:00:00+03:00`,
          inLanguage: 'tr-TR',
          mainEntity: {
            '@type': 'Person',
            '@id': `${SITE_URL}/guzide-mertcan-kimdir#person`,
            name: 'Güzide Mertcan',
            alternateName: ['MasterChef Güzide', 'Güzide Mertcan TAAM Club'],
            jobTitle: 'TAAM Club Kurucusu ve Restoran İşletmecisi',
            url: `${SITE_URL}/guzide-mertcan-kimdir`,
            image: `${SITE_URL}/images/founder/guzide-mertcan-3.jpg`,
            worksFor: { '@id': `${SITE_URL}/#organization` },
            sameAs: [
              'https://www.instagram.com/guzidemertcan/?hl=tr',
              'https://www.youtube.com/@Guzide_Mertcan',
            ],
          },
        },
        {
          '@type': 'Book',
          name: 'Bal Kabaklı Cheesecake',
          author: { '@id': `${SITE_URL}/guzide-mertcan-kimdir#person` },
          publisher: { '@type': 'Organization', name: 'Ephesus Yayınları' },
          inLanguage: 'tr-TR',
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: "Güzide Mertcan MasterChef'te hangi sezonda yarıştı?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: "Güzide Mertcan, TV8 MasterChef Türkiye 2019 sezonunda yarışarak 3. oldu; ardından 2023 MasterChef All Star kadrosunda yer aldı.",
              },
            },
            {
              '@type': 'Question',
              name: "Güzide Mertcan'ın restoranı nerede?",
              acceptedAnswer: {
                '@type': 'Answer',
                text: "Güzide Mertcan'ın kurucusu olduğu TAAM Club, İstanbul Gaziosmanpaşa Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde yer alır.",
              },
            },
          ],
        },
      ],
    },
    {
      path: '/guzide-mertcan',
      canonical: '/guzide-mertcan-kimdir',
      lang: 'tr',
      inSitemap: false,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'Güzide Mertcan Kimdir? | TAAM Club',
      description: 'Güzide Mertcan hakkında güncel bilgiler için Güzide Mertcan Kimdir sayfasına yönlendiriliyorsunuz.',
      h1: 'Güzide Mertcan',
      bodyHtml: `<p>Detaylı bilgi için <a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a> sayfasını ziyaret edebilirsiniz.</p>`,
      extraSchema: [],
    },
    {
      path: '/hakkimizda',
      canonical: '/about',
      lang: 'tr',
      inSitemap: false,
      lastmod: TODAY,
      priority: '0.8',
      changefreq: 'monthly',
      title: 'TAAM Club Hakkında | TEM Cadde AVM Restoran',
      description: 'TAAM Club hakkında güncel bilgiler için Hakkımızda sayfasına yönlendiriliyorsunuz.',
      h1: 'TAAM Club Hakkında',
      bodyHtml: '<p>Detaylı bilgi için <a href="/about">TAAM Club Hakkında</a> sayfasını ziyaret edin.</p>',
      extraSchema: [],
    },
    {
      path: '/taam-club-nedir',
      canonical: '/taam-club-nedir',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'TAAM Ne Demek? TAAM Nedir, Anlamı ve TAAM Club Hikâyesi',
      description:
        'TAAM ne demek? Arapça kökenli "ta’âm" (yemek, lezzet, sofra nimeti) anlamı, nasıl okunur ve Güzide Mertcan’ın TAAM Club konsepti hakkında her şey.',
      h1: 'TAAM Ne Demek? TAAM Nedir ve TAAM Club Konsepti',
      bodyHtml: `
        <p><strong>TAAM</strong>, Arapça kökenli <strong>"ta’âm" (طعام)</strong> kelimesinden gelir ve Türkçede de <strong>"yemek, aş, lezzet, sofra nimeti"</strong> anlamını taşır. Bu köklü anlamdan ilham alan <strong>TAAM Club (Taam by Güzide Mertcan)</strong>, İstanbul Gaziosmanpaşa TEM Cadde AVM'de modern fast-casual restoran ve gastro-market deneyimini bir araya getiren, MasterChef Türkiye 2019 3.'sü Güzide Mertcan tarafından kurulan yemek kulübüdür.</p>
        <h2>TAAM Kelimesinin Kökeni ve Nasıl Okunur?</h2>
        <p>Arapça "ta’âm" (طعام) kökünden Türkçeye geçen "taam" kelimesi, TDK sözlüklerinde de "yemek, aş ve sofra nimeti" olarak tanımlanır. Kökenindeki uzun "a" sesini yansıtmak için çift "A" harfiyle <strong>TAAM (Ta-am)</strong> şeklinde yazılır ve okunur. İnternet aramalarında zaman zaman "Tamm", "Tamm Restaurant", "Tam Club" veya "Taam Restaurant" şeklinde yazılsa da işletmenin resmî adı <strong>TAAM Club</strong>'tır.</p>
        <h2>TAAM Club Menüsünde Neler Var?</h2>
        <ul>
          <li><strong>Smash Burgerler:</strong> S (80 g), M (160 g) ve L (240 g) %100 yerli dana köfte seçenekleriyle Kastamonu Ateşi, Trüflü Mantarlı, Füme Kaburgalı ve Taam İmza Burger (<a href="/menu/smash-burger">Smash Burger Menüsü</a>).</li>
          <li><strong>Çıtır &amp; Çevirme Tavuk:</strong> 24 saat marine çıtır tavuk burgerler, 6/10/14 adetlik çıtır kanat ve parçalar ile 4 kişilik Bütün Tavuk Aile Kutusu (<a href="/menu/citir-tavuk">Çıtır Tavuk</a>).</li>
          <li><strong>Pizza &amp; Panuozzo:</strong> 72 saat soğuk fermantasyon hamurlu artizan pizzalar ve İtalyan ekmeği yorumu Panuozzo çeşitleri (<a href="/menu/pizza">Pizza Menüsü</a>).</li>
          <li><strong>Kahvaltı, Salata Bar, Çocuk Menüsü ve Tatlılar:</strong> Her gün 08:00'de başlayan kahvaltı tabakları, Kendi Kaseni Yap Salata Bar, Çocuk Menüsü (490 TL), Cookie Dondurma ve Amerikan Pancake.</li>
        </ul>
        <h2>Konum, Çalışma Saatleri ve İletişim</h2>
        <p>TAAM Club, <strong>${escapeHtml(brand.addressFull)} (TEM Cadde AVM)</strong> adresinde haftanın 7 günü <strong>08:00 – 23:00</strong> saatleri arasında hizmet verir. Bilgi için <a href="tel:+905393891537">0539 389 15 37</a> numarasından ulaşabilir veya <a href="/online-siparis">Online Sipariş</a> sayfamızdan sipariş verebilirsiniz.</p>
        <h2>Sık Sorulan Sorular</h2>
        <h3>TAAM ne demek?</h3>
        <p>TAAM, Arapça kökenli "ta’âm" (طعام) kelimesinden gelir ve "yemek, aş, lezzet, sofra nimeti" anlamını taşır.</p>
        <h3>TAAM Club kimin restoranı?</h3>
        <p>TAAM Club, MasterChef Türkiye 2019 3.'sü Güzide Mertcan tarafından kurulan restorandır (<a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a>).</p>
        <h3>TAAM nasıl okunur ve yazılır?</h3>
        <p>Çift "A" harfiyle "TAAM" (Ta-am) olarak yazılır ve okunur; resmî marka adı TAAM Club'tır.</p>
        <p><a href="/about">Hakkımızda</a> · <a href="/menu">Tüm Menü ve Fiyatlar</a> · <a href="/iletisim-ulasim">Yol Tarifi</a> · <a href="/blog">Blog Rehberleri</a></p>
      `,
      extraSchema: [
        {
          '@type': 'DefinedTerm',
          '@id': `${SITE_URL}/taam-club-nedir#term`,
          name: 'TAAM (Ta’âm)',
          alternateName: ['Taam', 'Ta’âm', 'TAAM Club', 'Taam Restaurant'],
          description:
            'Arapça kökenli "ta’âm" (طعام) kelimesinden gelen, Türkçede "yemek, lezzet, sofra nimeti" anlamına sahip sözcük ve TAAM Club restoranının adı.',
          inDefinedTermSet: `${SITE_URL}/taam-club-nedir`,
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'TAAM ne demek?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'TAAM, Arapça kökenli "ta’âm" (طعام) kelimesinden gelir ve Türkçede de "yemek, aş, lezzet, sofra nimeti" anlamını taşır.',
              },
            },
            {
              '@type': 'Question',
              name: 'TAAM nasıl okunur ve yazılır?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Kökenindeki uzun "a" sesini yansıtacak şekilde çift "A" harfiyle "TAAM" (Ta-am) olarak yazılır ve okunur. Resmî marka adı TAAM Club’tır.',
              },
            },
            {
              '@type': 'Question',
              name: 'TAAM Club nedir ve nerededir?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: `TAAM Club (Taam by Güzide Mertcan), İstanbul Gaziosmanpaşa TEM Cadde AVM (${brand.addressFull}) adresinde her gün 08:00–23:00 arası hizmet veren modern yemek kulübüdür.`,
              },
            },
          ],
        },
      ],
    },
    {
      path: '/about',
      canonical: '/about',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'TAAM Club Hakkında | TEM Cadde AVM Restoran',
      description:
        "Gaziosmanpaşa TEM Cadde AVM'de aile yemeği, smash burger, pizza, çıtır tavuk ve kahvaltı. TAAM Club hikâyesi, menü ve yol tarifi.",
      h1: 'TAAM Club Hakkında — Modern Fast-Casual Restoran',
      bodyHtml: `
        <p><strong>MasterChef Güzide Mertcan'ın restoranı TAAM Club (Taam by Güzide Mertcan)</strong>, İstanbul Gaziosmanpaşa'da Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde yer almaktadır.</p>
        <ul>
          <li>Adres: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)</li>
          <li>Çalışma Saatleri: Her gün 08:00 – 23:00</li>
          <li>Telefon: <a href="tel:+905393891537">0539 389 15 37</a></li>
          <li>Menü &amp; Fiyatlar: <a href="/menu">TAAM Club Güncel Menü ve Fiyatları</a></li>
          <li>Ulaşım &amp; Harita: <a href="/iletisim-ulasim">Adres, Otopark ve Yol Tarifi</a></li>
        </ul>
      `,
      extraSchema: [],
    },
    {
      path: '/about/en',
      canonical: '/about/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.7',
      changefreq: 'monthly',
      title: 'About TAAM Club | Gourmet Restaurant Istanbul',
      description:
        'TAAM Club at TEM Cadde Mall, Gaziosmanpasa: handcrafted smash burgers, pizza, crispy chicken and breakfast. Explore menu and directions.',
      h1: 'About TAAM Club by Güzide Mertcan',
      bodyHtml:
        '<p>TAAM Club (Taam by Güzide Mertcan) is located at Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa, Istanbul (TEM Cadde AVM). Open daily 08:00 – 23:00. We serve handcrafted smash burgers, 24-hour marinated crispy chicken, rotisserie chicken, pizza, panuozzo, breakfast plates, kids menus, and a build-your-own salad bar.</p><p><a href="/menu/en">View Full Menu</a> · <a href="/online-siparis/en">Online Order</a> · <a href="/contact/en">Directions &amp; Contact</a> · <a href="/franchise/en">Franchise</a> · <a href="/careers/en">Careers</a></p>',
      extraSchema: [],
    },
    {
      path: '/menu/en',
      canonical: '/menu/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'weekly',
      title: 'TAAM Club by Güzide Mertcan Menu & Prices | Istanbul',
      description:
        'Full menu and current prices for TAAM Club by Güzide Mertcan in Istanbul: Smash Burgers, Crispy & Rotisserie Chicken, Pizza, Panuozzo, Breakfast & Salad Bar.',
      h1: 'TAAM Club Menu & Prices (Istanbul)',
      bodyHtml:
        '<p>Explore TAAM Club by Güzide Mertcan menu in Gaziosmanpaşa, Istanbul (TEM Cadde AVM): Smash Burgers (S/M/L), 24-hour marinated Crispy Chicken, Rotisserie Chicken, Pizza, Panuozzo, Breakfast Plates, Kids Menu, and Build-Your-Own Salad Bar.</p><p><a href="/menu">Turkish Full Menu &amp; Price List</a> · <a href="/online-siparis/en">Online Order</a> · <a href="/contact/en">Address &amp; Hours</a></p>',
      extraSchema: [],
    },
    {
      path: '/contact/en',
      canonical: '/contact/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.7',
      changefreq: 'monthly',
      title: 'TAAM Club Contact & Directions | Istanbul',
      description:
        'Reach TAAM Club at TEM Cadde Mall in Gaziosmanpasa, Istanbul. Find map directions, contact channels, and full menu.',
      h1: 'Contact TAAM Club Istanbul',
      bodyHtml:
        '<p>Address: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa, Istanbul (TEM Cadde AVM). Hours: Daily 08:00 – 23:00. Phone: <a href="tel:+905393891537">+90 539 389 15 37</a>. Email: info@taamclub.com.</p><p><a href="/en">English Home</a> · <a href="/menu/en">Menu</a> · <a href="/about/en">About TAAM Club</a></p>',
      extraSchema: [],
    },
    {
      path: '/franchise/en',
      canonical: '/franchise/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      ogImage: `${SITE_URL}/images/og-franchise.jpg`,
      title: 'TAAM Club Franchise Application | Restaurant Partnership',
      description:
        'Apply for a TAAM Club (by Güzide Mertcan) restaurant franchise. Fast pre-application for food & hospitality investors.',
      h1: 'TAAM Club Franchise & Partnership',
      bodyHtml:
        '<p>TAAM Club (by Güzide Mertcan) welcomes franchise and restaurant partnership applications across Istanbul and Turkey. Investment and franchise terms are shared after preliminary evaluation. Contact: <a href="mailto:info@taamclub.com">info@taamclub.com</a>.</p><p><a href="/en">English Home</a> · <a href="/about/en">About Us</a> · <a href="/contact/en">Contact</a></p>',
      extraSchema: [],
    },
    {
      path: '/online-siparis/en',
      canonical: '/online-siparis/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.7',
      changefreq: 'weekly',
      title: 'TAAM Club Online Order | Yemeksepeti & Trendyol Yemek',
      description:
        'Order TAAM Club (by Güzide Mertcan) online via Yemeksepeti and Trendyol Yemek. Daily delivery & takeaway in Istanbul.',
      h1: 'TAAM Club Online Order',
      bodyHtml:
        '<p>Order TAAM Club online via <a href="https://yemek.go.link/gM56E">Yemeksepeti</a> or <a href="https://tgoyemek.com/restoranlar/495028#smash-burger">Trendyol Yemek</a>. Open daily 08:00 – 23:00.</p><p><a href="/menu/en">Explore Menu</a> · <a href="/contact/en">Location &amp; Contact</a></p>',
      extraSchema: [],
    },
    {
      path: '/careers/en',
      canonical: '/careers/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.6',
      changefreq: 'monthly',
      title: 'Careers & Job Opportunities | TAAM Club Istanbul',
      description:
        'Join the TAAM Club team in Gaziosmanpaşa, Istanbul. Open kitchen, pizza, barista, and service positions.',
      h1: 'Careers at TAAM Club',
      bodyHtml:
        '<p>Join the TAAM Club team in Gaziosmanpaşa, Istanbul. We welcome kitchen, pizza, barista, and hospitality applicants via our careers form or info@taamclub.com.</p><p><a href="/en">English Home</a> · <a href="/about/en">About TAAM Club</a> · <a href="/contact/en">Contact</a></p>',
      extraSchema: [],
    },
    {
      path: '/en',
      canonical: '/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.8',
      changefreq: 'monthly',
      title: 'TAAM Club Istanbul | Gourmet Burgers & Crispy Chicken',
      description:
        'TAAM Club (by Güzide Mertcan) is a gourmet burger and crispy chicken restaurant in Gaziosmanpaşa, Istanbul. Explore menu and directions.',
      h1: 'TAAM Club Istanbul — Gourmet Burgers & Crispy Chicken',
      bodyHtml: `
        <p><strong>Quick Answer:</strong> TAAM Club (by Güzide Mertcan) is a modern restaurant located at ${escapeHtml(brand.addressFull)} (TEM Cadde AVM), offering handcrafted smash burgers, 24-hour marinated crispy chicken, pizza, panuozzo, and breakfast. Open daily from 08:00 to 23:00.</p>
        <ul>
          <li>Location: ${escapeHtml(brand.addressFull)} (TEM Cadde AVM)</li>
          <li>Hours: Every day, 08:00 – 23:00</li>
          <li>Specialties: Smash burgers, 24-hour marinated crispy chicken, pizza, panuozzo, breakfast, kids menu</li>
        </ul>
        <section>
          <h2>Explore TAAM Club in English</h2>
          <ul>
            <li><a href="/menu/en">Full Menu &amp; Prices</a></li>
            <li><a href="/online-siparis/en">Online Order (Yemeksepeti &amp; Trendyol)</a></li>
            <li><a href="/about/en">About TAAM Club</a></li>
            <li><a href="/contact/en">Contact &amp; Directions</a></li>
            <li><a href="/franchise/en">Franchise Application</a></li>
            <li><a href="/careers/en">Careers at TAAM Club</a></li>
          </ul>
        </section>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          '@id': `${SITE_URL}/#faq`,
          mainEntity: [
            {
              '@type': 'Question',
              name: 'What is TAAM Club and where is it located?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: `TAAM Club is a modern restaurant located at ${brand.addressFull} (TEM Cadde AVM), offering handcrafted smash burgers, 24-hour marinated crispy chicken, pizza, panuozzo, and breakfast.`,
              },
            },
            {
              '@type': 'Question',
              name: 'Are there family and kids-friendly menu options?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yes. We offer a 4-person Whole Rotisserie Chicken Family Box, Kids Menu (Beef or Chicken Burger with french fries and ayran), shareable pizzas, and a Build-Your-Own Salad Bar.',
              },
            },
          ],
        },
      ],
    },
    {
      path: '/restaurant',
      canonical: '/en',
      lang: 'en',
      inSitemap: false,
      lastmod: TODAY,
      title: 'TAAM Club Istanbul | Gourmet Burgers & Crispy Chicken',
      description: 'TAAM Club is a gourmet burger and crispy chicken restaurant in Gaziosmanpaşa, Istanbul.',
      h1: 'TAAM Club Restaurant Istanbul',
      bodyHtml: '<p>Visit our <a href="/en">English overview page</a> for full restaurant details.</p>',
      extraSchema: [],
    },
    {
      path: '/contact',
      canonical: '/contact',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'TAAM Club Nerede? Adres, Yol Tarifi, Saatler & Telefon',
      description:
        'TAAM Club (Taam by Güzide Mertcan) Gaziosmanpaşa TEM Cadde AVM adres, harita, otopark, 08:00 – 23:00 çalışma saatleri ve 0539 389 15 37 telefon bilgileri.',
      h1: 'TAAM Club İletişim — Adres, Yol Tarifi, Saatler ve Telefon',
      bodyHtml: `
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong>, İstanbul Gaziosmanpaşa'da Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde her gün 08:00 – 23:00 saatleri arasında hizmet verir.</p>
        <ul>
          <li>Açık Adres: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)</li>
          <li>Telefon: <a href="tel:+905393891537">0539 389 15 37</a></li>
          <li>E-posta: info@taamclub.com</li>
          <li>Çalışma Saatleri: Pazartesi – Pazar 08:00 – 23:00</li>
          <li>Otopark: TEM Cadde AVM otopark imkânı mevcuttur.</li>
          <li>Yol Tarifi: <a href="${escapeHtml(brand.googleMapsUrl)}">Google Haritalar Yol Tarifi</a> · <a href="/iletisim-ulasim">Detaylı Ulaşım Rehberi</a></li>
        </ul>
      `,
      extraSchema: [],
    },
    {
      path: '/franchise',
      canonical: '/franchise',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.9',
      changefreq: 'monthly',
      ogImage: `${SITE_URL}/images/og-franchise.jpg`,
      title: 'TAAM Club Franchise Başvurusu | Lokanta & Yemek Sektörü İş Birliği',
      description:
        'TAAM Club (Taam by Güzide Mertcan) franchise başvurusu. Yemek sektörü ve lokanta yatırımcıları için hızlı ön başvuru. Yatırım ve franchise koşulları ön değerlendirme sonrası paylaşılmaktadır.',
      h1: 'TAAM Club Franchise Başvurusu — Yemek Sektörü & Lokanta İş Birliği',
      bodyHtml: `
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong>, lokanta ve yemek sektöründe güçlü marka bilinirliği, açık mutfak standardı ve zengin menüsüyle (smash burger, çıtır &amp; çevirme tavuk, taş fırın pizza, panuozzo, kahvaltı) Türkiye genelinde franchise ve iş birliği başvuruları kabul etmektedir.</p>
        <p><strong>Yatırım ve franchise koşulları ön değerlendirme sonrası paylaşılmaktadır.</strong></p>
        <h2>Hızlı Başvuru Bilgileri</h2>
        <ul>
          <li>Online Başvuru Formu: Ad, Soyad, Telefon, Şehir ve İlçe bilgileriyle 30 saniyede ön başvuru.</li>
          <li>E-posta: <a href="mailto:info@taamclub.com">info@taamclub.com</a></li>
          <li>Merkez Şube: Mevlana Mah. 881. Sok. No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)</li>
        </ul>
        <p><a href="/menu">TAAM Club Menü &amp; Fiyatları</a> · <a href="/kurucu-hakkinda">Kurucu: Güzide Mertcan</a> · <a href="/iletisim-ulasim">İletişim ve Ulaşım</a></p>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'TAAM Club franchise yatırım ve bayilik şartları nelerdir?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Yatırım ve franchise koşulları ön değerlendirme sonrası paylaşılmaktadır. Web sitemizdeki kısa franchise başvuru formunu doldurabilirsiniz.',
              },
            },
            {
              '@type': 'Question',
              name: 'Lokanta veya yemek sektörü tecrübem olmadan başvurabilir miyim?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Evet. Tüm franchise iş ortaklarımıza kapsamlı mutfak, servis ve operasyon eğitimi verilmektedir.',
              },
            },
          ],
        },
      ],
    },
    {
      path: '/careers',
      canonical: '/careers',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.6',
      changefreq: 'monthly',
      title: 'Kariyer | TAAM Club Ekibine Katıl',
      description: 'TAAM Club mutfak ve servis ekibi kariyer fırsatları ve başvuru bilgileri.',
      h1: 'TAAM Club Kariyer',
      bodyHtml: '<p>TAAM Club İstanbul Gaziosmanpaşa ekibine katılmak için kariyer sayfamızdan başvurabilirsiniz.</p>',
      extraSchema: [],
    },
    {
      path: '/blog',
      canonical: '/blog',
      lang: 'tr',
      inSitemap: true,
      lastmod: publishedPosts[0]?.updatedAt || TODAY,
      priority: '0.85',
      changefreq: 'weekly',
      title: 'TAAM Club Blog | Gurme Burger, Çıtır Tavuk ve Rehberler',
      description:
        'TAAM Club mutfağından gurme burger teknikleri, çıtır tavuk ipuçları, el yapımı soslar ve Gaziosmanpaşa yeme-içme rehberleri.',
      h1: 'TAAM Club Blog',
      bodyHtml: `
        <p>Gurme burger, çıtır tavuk, el yapımı soslar ve İstanbul Gaziosmanpaşa yeme-içme kültürü üzerine özgün rehberler.</p>
        <ul>
          ${publishedPosts
            .map(
              (p) =>
                `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a> — ${escapeHtml(p.metaDescription)}</li>`,
            )
            .join('\n')}
        </ul>
      `,
      extraSchema: [
        {
          '@type': 'Blog',
          name: 'TAAM Club Blog',
          url: `${SITE_URL}/blog`,
          inLanguage: 'tr-TR',
        },
      ],
    },
    {
      path: '/iletisim-ulasim/en',
      canonical: '/iletisim-ulasim/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      title: 'TAAM Club Location, Address & Directions | Gaziosmanpasa',
      description:
        'How to get to TAAM Club in TEM Cadde AVM, Gaziosmanpasa, Istanbul. Address, opening hours, Google Maps directions, and contact details.',
      h1: 'TAAM Club Location, Address & Directions',
      bodyHtml: `
        <p><strong>TAAM Club (TAAM by Güzide Mertcan)</strong> is located inside TEM Cadde AVM in Gaziosmanpaşa on the European side of Istanbul. Open every day from 08:00 to 23:00, our restaurant welcomes families, friend groups, and local visitors for breakfast, lunch, dinner, and coffee breaks.</p>
        <h2>Address &amp; Official Contact Information</h2>
        <ul>
          <li><strong>Full Address:</strong> ${escapeHtml(brand.addressFull)} (TEM Cadde AVM)</li>
          <li><strong>Opening Hours:</strong> Monday – Sunday, 08:00 – 23:00</li>
          <li><strong>Phone &amp; WhatsApp:</strong> <a href="tel:+905393891537">+90 539 389 15 37</a></li>
          <li><strong>Email:</strong> ${escapeHtml(brand.email)}</li>
          <li><strong>Google Maps:</strong> <a href="${escapeHtml(brand.googleMapsUrl)}">Open Directions in Google Maps</a></li>
        </ul>
        <h2>What to Expect When You Visit</h2>
        <p>Whether you are visiting TEM Cadde AVM for shopping or planning a family dinner in Gaziosmanpaşa, our menu offers S/M/L smash burgers, 24-hour marinated crispy chicken, 4-person Whole Rotisserie Chicken Family Box, 180 g dough pizzas, Panuozzo, breakfast plates, a Build-Your-Own Salad Bar, Kids Menus, and warm desserts.</p>
        <p><a href="/menu/en">View Full Menu</a> · <a href="/online-siparis/en">Online Delivery</a> · <a href="/contact/en">Contact Page</a> · <a href="/masterchef-guzide-restorani-nerede/en">Restaurant Guide</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/gaziosmanpasa-burger-restaurant/en',
      canonical: '/gaziosmanpasa-burger-restaurant/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      title: 'Gourmet Burgers & Crispy Chicken in Gaziosmanpasa | TAAM Club',
      description:
        'Looking for gourmet smash burgers and 24-hour marinated crispy chicken in Gaziosmanpasa, Istanbul? Explore TAAM Club menu and directions.',
      h1: 'Gourmet Burgers & Crispy Chicken in Gaziosmanpasa',
      bodyHtml: `
        <p><strong>TAAM Club (TAAM by Güzide Mertcan)</strong> is a chef-founded gourmet burger and crispy chicken restaurant located at TEM Cadde AVM in Gaziosmanpaşa, Istanbul. Founded by Güzide Mertcan (MasterChef Turkey 2019 3rd place), TAAM Club prepares every burger and chicken dish fresh to order.</p>
        <h2>Signature Smash Burgers (S / M / L Portions)</h2>
        <p>Each smash burger is pressed onto a high-heat cast-iron griddle during the first seconds of cooking for caramelized edges and a juicy center, served with crispy fries. Guests can choose S (80 g), M (160 g), or L (240 g) domestic beef patties across recipes including Kastamonu Ateşi, Truffle Mushroom, Smoked Rib, Spicy Mexican, and Taam Signature Burger.</p>
        <h2>24-Hour Marinated Crispy Chicken &amp; More</h2>
        <p>Alongside smash burgers, our kitchen serves 24-hour marinated Crispy Chicken Burgers, 6/10/14-piece Crispy Wings and Tenders, slow-roasted Rotisserie Chicken, 180 g dough pizzas, Panuozzo sandwiches, breakfast plates, Kids Menus (490 TL), and a Build-Your-Own Salad Bar.</p>
        <h2>Visit or Order Online</h2>
        <p>Open daily 08:00 – 23:00 at ${escapeHtml(brand.addressFull)} (TEM Cadde AVM). Phone: <a href="tel:+905393891537">+90 539 389 15 37</a>.</p>
        <p><a href="/menu/smash-burger/en">Smash Burgers</a> · <a href="/menu/citir-tavuk/en">Crispy Chicken</a> · <a href="/menu/en">Full Menu</a> · <a href="/iletisim-ulasim/en">Directions</a> · <a href="/online-siparis/en">Online Order</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/masterchef-guzide-restorani-nerede/en',
      canonical: '/masterchef-guzide-restorani-nerede/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      title: 'Where Is Güzide Mertcan’s Restaurant? | TAAM Club Istanbul',
      description:
        'TAAM Club by Güzide Mertcan is located at TEM Cadde AVM, Gaziosmanpasa, Istanbul. Find directions, opening hours, and menu highlights.',
      h1: 'Where Is Güzide Mertcan’s Restaurant (TAAM Club)?',
      bodyHtml: `
        <p><strong>TAAM Club (TAAM by Güzide Mertcan)</strong>, the restaurant founded by Güzide Mertcan (MasterChef Turkey 2019 3rd place and MasterChef All Star 2023), is located at <strong>${escapeHtml(brand.addressFull)} (TEM Cadde AVM)</strong> in Gaziosmanpaşa, Istanbul.</p>
        <h2>Location &amp; Opening Hours</h2>
        <ul>
          <li><strong>Restaurant Name:</strong> TAAM Club (TAAM by Güzide Mertcan)</li>
          <li><strong>Address:</strong> ${escapeHtml(brand.addressFull)} (TEM Cadde AVM)</li>
          <li><strong>Opening Hours:</strong> Open every day 08:00 – 23:00</li>
          <li><strong>Phone:</strong> <a href="tel:+905393891537">+90 539 389 15 37</a></li>
        </ul>
        <h2>Signature Dishes on the Menu</h2>
        <p>Guests visit TAAM Club for S/M/L smash burgers seared to order, 24-hour marinated crispy chicken burgers and wings, 4-person Whole Rotisserie Chicken Family Box, 180 g dough pizzas, Italian-style Panuozzo, breakfast plates, Build-Your-Own Salad Bar, Kids Menus, and warm Cookie Ice Cream.</p>
        <p><a href="${escapeHtml(brand.googleMapsUrl)}">Google Maps Directions</a> · <a href="/guzide-mertcan-kimdir/en">Who Is Güzide Mertcan?</a> · <a href="/menu/en">Explore Menu</a> · <a href="/online-siparis/en">Online Order</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/kurucu-hakkinda/en',
      canonical: '/kurucu-hakkinda/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      title: 'Founder Story: Güzide Mertcan & TAAM Club | Istanbul',
      description:
        'The founding story and kitchen vision behind TAAM Club (TAAM by Güzide Mertcan) in Gaziosmanpasa, Istanbul.',
      h1: 'Founder Story: Güzide Mertcan & TAAM Club',
      bodyHtml: `
        <p><strong>TAAM Club (TAAM by Güzide Mertcan)</strong> was founded in Gaziosmanpaşa, Istanbul by Güzide Mertcan with a clear culinary philosophy: combine chef-level kitchen discipline with approachable, family-friendly hospitality under one roof.</p>
        <h2>Kitchen Philosophy &amp; Craftsmanship</h2>
        <p>From 100% domestic beef smash burgers seared to order and 24-hour house-marinated crispy chicken to 180 g long-fermented pizza dough and house-made sauces (truffle aioli, honey mustard mayo, ranch), every recipe is standardized for consistent daily quality.</p>
        <h2>A Modern Gathering Place at TEM Cadde AVM</h2>
        <p>Rather than focusing on a single dish, TAAM Club welcomes mixed tables—kids, families, and friend groups—with smash burgers, crispy and rotisserie chicken, pizza, panuozzo, breakfast plates, salad bowls, and desserts daily from 08:00 to 23:00 at ${escapeHtml(brand.addressFull)}.</p>
        <p><a href="/guzide-mertcan-kimdir/en">Who Is Güzide Mertcan?</a> · <a href="/about/en">About TAAM Club</a> · <a href="/menu/en">Menu</a> · <a href="/iletisim-ulasim/en">Directions</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/guzide-mertcan-kimdir/en',
      canonical: '/guzide-mertcan-kimdir/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      title: 'Who Is Güzide Mertcan? | Founder of TAAM Club Istanbul',
      description:
        'Güzide Mertcan finished 3rd in MasterChef Turkey 2019 and founded TAAM Club in Gaziosmanpasa, Istanbul. Official links and restaurant info.',
      h1: 'Who Is Güzide Mertcan?',
      bodyHtml: `
        <p><strong>Güzide Mertcan</strong> is a Turkish culinary entrepreneur and the founder of <strong>TAAM Club (TAAM by Güzide Mertcan)</strong> in Gaziosmanpaşa, Istanbul. She gained wide recognition by finishing <strong>3rd in MasterChef Turkey 2019</strong> and later returning as a contestant on <strong>MasterChef All Star 2023</strong>.</p>
        <h2>MasterChef Journey &amp; Culinary Focus</h2>
        <p>Known for disciplined kitchen work, balanced plating, and attention to ingredient quality throughout MasterChef Turkey 2019 and All Star 2023, Güzide Mertcan translated her culinary approach into a permanent restaurant concept in Istanbul.</p>
        <h2>Founder of TAAM Club (TEM Cadde AVM)</h2>
        <p>At TAAM Club (${escapeHtml(brand.addressFull)}, open daily 08:00 – 23:00), the menu brings together S/M/L smash burgers, 24-hour marinated crispy chicken, rotisserie chicken, 180 g dough pizzas, Panuozzo, breakfast plates, a Build-Your-Own Salad Bar, Kids Menus, and warm desserts.</p>
        <h2>Frequently Asked Questions</h2>
        <h3>Which season of MasterChef did Güzide Mertcan compete in?</h3>
        <p>She placed 3rd in MasterChef Turkey 2019 and also competed in MasterChef All Star 2023.</p>
        <h3>Where is Güzide Mertcan’s restaurant located?</h3>
        <p>TAAM Club is located at ${escapeHtml(brand.addressFull)} (TEM Cadde AVM), Gaziosmanpaşa, Istanbul.</p>
        <p><a href="/kurucu-hakkinda/en">Brand &amp; Founder Story</a> · <a href="/masterchef-guzide-restorani-nerede/en">Restaurant Location</a> · <a href="/menu/en">View Menu</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/taam-club-nedir/en',
      canonical: '/taam-club-nedir/en',
      lang: 'en',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.75',
      changefreq: 'monthly',
      title: 'What Is TAAM Club? Concept & Menu | Istanbul',
      description:
        'Discover TAAM Club (TAAM by Güzide Mertcan) in Gaziosmanpasa, Istanbul: concept, menu variety, and family dining experience.',
      h1: 'What Is TAAM Club?',
      bodyHtml: `
        <p><strong>TAAM Club (TAAM by Güzide Mertcan)</strong> is a modern fast-casual restaurant and culinary club in Gaziosmanpaşa, Istanbul, founded by Güzide Mertcan (MasterChef Turkey 2019 3rd place). Located inside TEM Cadde AVM, TAAM Club combines an open-kitchen dining experience with a diverse menu designed for every age.</p>
        <h2>One Menu for Every Taste at the Table</h2>
        <ul>
          <li><strong>Smash Burgers:</strong> S (80 g), M (160 g), and L (240 g) domestic beef patties seared to order and served with fries (<a href="/menu/smash-burger/en">Smash Burgers</a>).</li>
          <li><strong>Crispy &amp; Rotisserie Chicken:</strong> 24-hour marinated crispy chicken burgers, 6/10/14-piece wings and tenders, and the 4-person Whole Chicken Family Box (<a href="/menu/citir-tavuk/en">Crispy Chicken</a>).</li>
          <li><strong>Pizza &amp; Panuozzo:</strong> 180 g long-fermented dough pizzas and freshly baked Panuozzo sandwiches, including meatless options (<a href="/menu/pizza/en">Pizza Menu</a>).</li>
          <li><strong>Breakfast, Salad Bar, Kids Menu &amp; Desserts:</strong> Sourdough, Croissant, and Simit breakfast plates, Build-Your-Own Salad Bar, Kids Menu (490 TL), warm Cookie Ice Cream, and American Pancakes.</li>
        </ul>
        <h2>Location &amp; Hours</h2>
        <p>Open daily 08:00 – 23:00 at ${escapeHtml(brand.addressFull)} (TEM Cadde AVM). Phone: <a href="tel:+905393891537">+90 539 389 15 37</a>.</p>
        <p><a href="/about/en">About Us</a> · <a href="/menu/en">Full Menu</a> · <a href="/iletisim-ulasim/en">Location &amp; Directions</a> · <a href="/blog/en">Blog</a></p>
      `,
      extraSchema: [],
    },
    {
      path: '/blog/en',
      canonical: '/blog/en',
      lang: 'en',
      inSitemap: true,
      lastmod: publishedPosts[0]?.updatedAt || TODAY,
      priority: '0.75',
      changefreq: 'weekly',
      title: 'TAAM Club Blog | Gourmet Burgers, Crispy Chicken & Guides',
      description:
        'Stories, culinary guides, and food culture from TAAM Club in Gaziosmanpasa, Istanbul: smash burgers, panuozzo, crispy chicken, and events.',
      h1: 'TAAM Club Blog',
      bodyHtml: `
        <p>Culinary guides and stories from TAAM Club in Gaziosmanpaşa, Istanbul.</p>
        <ul>
          ${(publishedPostsEn.length > 0 ? publishedPostsEn : publishedPosts)
            .map(
              (p) =>
                `<li><a href="/blog/${escapeHtml(p.slug)}/en">${escapeHtml(p.title)}</a> — ${escapeHtml(p.metaDescription)}</li>`,
            )
            .join('\n')}
        </ul>
      `,
      extraSchema: [
        {
          '@type': 'Blog',
          name: 'TAAM Club Blog',
          url: `${SITE_URL}/blog/en`,
          inLanguage: 'en-US',
        },
      ],
    },
  ];

  const inlineRouteLabels = {
    '/menu': { tr: 'Menü', en: 'Menu' },
    '/menu/smash-burger': { tr: 'Smash Burger Menüsü', en: 'Smash Burger Menu' },
    '/menu/tavuk-burger': { tr: 'Tavuk Burger Menüsü', en: 'Chicken Burger Menu' },
    '/menu/citir-tavuk': { tr: 'Çıtır Tavuk Menüsü', en: 'Crispy Chicken Menu' },
    '/menu/cevirme-tavuk': { tr: 'Çevirme Tavuk Menüsü', en: 'Rotisserie Chicken Menu' },
    '/menu/pizza': { tr: 'Pizza Menüsü', en: 'Pizza Menu' },
    '/menu/panuozzo': { tr: 'Panuozzo Menüsü', en: 'Panuozzo Menu' },
    '/menu/kahvalti': { tr: 'Kahvaltı Menüsü', en: 'Breakfast Menu' },
    '/menu/salata-bar': { tr: 'Salata Bar', en: 'Salad Bar' },
    '/menu/cocuk-menusu': { tr: 'Çocuk Menüsü', en: 'Kids Menu' },
    '/iletisim-ulasim': { tr: 'Adres & Yol Tarifi', en: 'Address & Directions' },
    '/contact': { tr: 'İletişim', en: 'Contact' },
    '/rezervasyon': { tr: 'Online Rezervasyon', en: 'Online Reservation' },
    '/online-siparis': { tr: 'Online Sipariş', en: 'Online Order' },
    '/yemek-kartlari': { tr: 'Geçerli Yemek Kartları', en: 'Accepted Meal Cards' },
    '/guzide-mertcan-kimdir': { tr: 'Güzide Mertcan Kimdir?', en: 'Who Is Güzide Mertcan?' },
    '/kurucu-hakkinda': { tr: 'Kurucu Hikâyesi', en: 'Founder Story' },
    '/masterchef-guzide-restorani-nerede': { tr: 'Restoran Nerede?', en: 'Restaurant Location' },
    '/taam-club-nedir': { tr: 'TAAM Ne Demek?', en: 'What Does TAAM Mean?' },
    '/about': { tr: 'Hakkımızda', en: 'About' },
    '/franchise': { tr: 'Franchise', en: 'Franchise' },
    '/blog': { tr: 'Blog', en: 'Blog' },
  };
  const linkifyInlinePaths = (text, lang) =>
    escapeHtml(text).replace(
      /\((\/[a-z0-9-]+(?:\/[a-z0-9-]+)*(?:,\s*\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)*)\)/g,
      (_m, group) => {
        const linked = group
          .split(',')
          .map((s) => s.trim())
          .map((raw) => {
            const clean = raw.replace(/\/en$/, '') || '/';
            const href = lang === 'en' ? (clean === '/' ? '/en' : `${clean}/en`) : clean;
            const mapped = inlineRouteLabels[clean];
            const label = mapped
              ? mapped[lang]
              : clean.startsWith('/blog/')
                ? lang === 'en'
                  ? 'Read Guide'
                  : 'İlgili Yazı'
                : clean.replace(/^\//, '').replace(/-/g, ' ');
            return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
          })
          .join(', ');
        return `(${linked})`;
      },
    );

  // Add every published blog post
  for (const post of publishedPosts) {
    const quickFactsHtml =
      post.quickFacts && post.quickFacts.length > 0
        ? `<dl>${post.quickFacts
            .map((f) => `<dt>${escapeHtml(f.label)}</dt><dd>${escapeHtml(f.value)}</dd>`)
            .join('')}</dl>`
        : '';

    const sectionsHtml = post.sections
      .map(
        (sec) => `
          <section>
            <h2>${escapeHtml(sec.heading)}</h2>
            ${sec.paragraphs.map((para) => `<p>${linkifyInlinePaths(para, 'tr')}</p>`).join('\n')}
            ${sec.bullets ? `<ul>${sec.bullets.map((b) => `<li>${linkifyInlinePaths(b, 'tr')}</li>`).join('')}</ul>` : ''}
            ${
              sec.table
                ? `<table><thead><tr>${sec.table.headers
                    .map((h) => `<th>${escapeHtml(h)}</th>`)
                    .join('')}</tr></thead><tbody>${sec.table.rows
                    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
                    .join('')}</tbody></table>`
                : ''
            }
          </section>
        `,
      )
      .join('\n');

    const faqHtml =
      post.faq && post.faq.length > 0
        ? `<section><h2>Sık Sorulan Sorular</h2>${post.faq
            .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${linkifyInlinePaths(f.a, 'tr')}</p>`)
            .join('')}</section>`
        : '';

    const extraSchema = [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.metaDescription,
        image: post.image,
        datePublished: post.publishedAt.includes('T') ? post.publishedAt : `${post.publishedAt}T09:00:00+03:00`,
        dateModified: post.updatedAt.includes('T') ? post.updatedAt : `${post.updatedAt}T12:00:00+03:00`,
        author: { '@type': 'Organization', name: post.author },
        publisher: {
          '@type': 'Organization',
          name: 'TAAM Club',
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/taam-logo.svg` },
        },
        mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
        inLanguage: 'tr-TR',
      },
    ];

    if (post.faq && post.faq.length > 0) {
      extraSchema.push({
        '@type': 'FAQPage',
        mainEntity: post.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    }

    routes.push({
      path: `/blog/${post.slug}`,
      canonical: `/blog/${post.slug}`,
      lang: 'tr',
      inSitemap: true,
      lastmod: post.updatedAt || post.publishedAt,
      priority: '0.75',
      changefreq: 'monthly',
      ogType: 'article',
      ogImage: post.image,
      title: post.metaTitle || `${post.title} | TAAM Club Blog`,
      description: post.metaDescription,
      h1: post.title,
      bodyHtml: `
        <article>
          <p><strong>Özet:</strong> ${linkifyInlinePaths(post.directAnswer, 'tr')}</p>
          ${quickFactsHtml}
          ${sectionsHtml}
          ${faqHtml}
          <p><a href="/blog">Tüm Blog Yazıları</a> · <a href="/menu">TAAM Club Menü</a> · <a href="/iletisim-ulasim">Ulaşım ve Adres</a></p>
        </article>
      `,
      extraSchema,
    });
  }

  // Add English prerendered version for every published blog post
  for (const postEn of publishedPostsEn) {
    const sectionsHtmlEn = postEn.sections
      .map(
        (sec) => `
          <section>
            <h2>${escapeHtml(sec.heading)}</h2>
            ${sec.paragraphs.map((para) => `<p>${linkifyInlinePaths(para, 'en')}</p>`).join('\n')}
            ${sec.bullets ? `<ul>${sec.bullets.map((b) => `<li>${linkifyInlinePaths(b, 'en')}</li>`).join('')}</ul>` : ''}
          </section>
        `,
      )
      .join('\n');

    const faqHtmlEn =
      postEn.faq && postEn.faq.length > 0
        ? `<section><h2>Frequently Asked Questions</h2>${postEn.faq
            .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${linkifyInlinePaths(f.a, 'en')}</p>`)
            .join('')}</section>`
        : '';

    const extraSchemaEn = [
      {
        '@type': 'BlogPosting',
        headline: postEn.title,
        description: postEn.metaDescription,
        image: postEn.image,
        datePublished: postEn.publishedAt.includes('T') ? postEn.publishedAt : `${postEn.publishedAt}T09:00:00+03:00`,
        dateModified: postEn.updatedAt.includes('T') ? postEn.updatedAt : `${postEn.updatedAt}T12:00:00+03:00`,
        author: { '@type': 'Organization', name: postEn.author },
        publisher: {
          '@type': 'Organization',
          name: 'TAAM Club',
          logo: { '@type': 'ImageObject', url: `${SITE_URL}/taam-logo.svg` },
        },
        mainEntityOfPage: `${SITE_URL}/blog/${postEn.slug}/en`,
        inLanguage: 'en-US',
      },
    ];

    if (postEn.faq && postEn.faq.length > 0) {
      extraSchemaEn.push({
        '@type': 'FAQPage',
        mainEntity: postEn.faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      });
    }

    routes.push({
      path: `/blog/${postEn.slug}/en`,
      canonical: `/blog/${postEn.slug}/en`,
      lang: 'en',
      inSitemap: true,
      lastmod: postEn.updatedAt || postEn.publishedAt,
      priority: '0.65',
      changefreq: 'monthly',
      ogType: 'article',
      ogImage: postEn.image,
      title: postEn.metaTitle || `${postEn.title} | TAAM Club Blog`,
      description: postEn.metaDescription,
      h1: postEn.title,
      bodyHtml: `
        <article>
          <p><strong>Summary:</strong> ${escapeHtml(postEn.directAnswer)}</p>
          ${sectionsHtmlEn}
          ${faqHtmlEn}
          <p><a href="/blog/en">All Blog Posts</a> · <a href="/menu/en">TAAM Club Menu</a> · <a href="/iletisim-ulasim/en">Location &amp; Directions</a></p>
        </article>
      `,
      extraSchema: extraSchemaEn,
    });
  }

  return routes;
}

function renderHtml(template, route, brand) {
  const canonicalUrl = route.canonical === '/' ? `${SITE_URL}/` : `${SITE_URL}${route.canonical}`;
  const ogImage = route.ogImage || DEFAULT_IMAGE;
  const ogType = route.ogType || 'website';
  const metaTitle = route.title.length > 65 ? `${route.title.slice(0, 62)}...` : route.title;
  const metaDesc = route.description.length > 160 ? `${route.description.slice(0, 157)}...` : route.description;

  const graph = {
    '@context': 'https://schema.org',
    '@graph': [buildWebSiteEntity(), buildRestaurantEntity(brand), ...(route.extraSchema || [])],
  };

  const baseTr =
    route.canonical === '/en'
      ? '/'
      : route.canonical.endsWith('/en')
        ? route.canonical.slice(0, -3) || '/'
        : route.canonical;
  const trHref = baseTr === '/' ? `${SITE_URL}/` : `${SITE_URL}${baseTr}`;
  const enHref = baseTr === '/' ? `${SITE_URL}/en` : `${SITE_URL}${baseTr}/en`;

  const headInjection = `
    <title>${escapeHtml(metaTitle)}</title>
    <meta name="description" content="${escapeHtml(metaDesc)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
    <link rel="alternate" hreflang="tr" href="${escapeHtml(trHref)}" />
    <link rel="alternate" hreflang="en" href="${escapeHtml(enHref)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeHtml(trHref)}" />
    <meta property="og:site_name" content="TAAM Club" />
    <meta property="og:type" content="${escapeHtml(ogType)}" />
    <meta property="og:title" content="${escapeHtml(metaTitle)}" />
    <meta property="og:description" content="${escapeHtml(metaDesc)}" />
    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="${route.lang === 'en' ? 'en_US' : 'tr_TR'}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(metaTitle)}" />
    <meta name="twitter:description" content="${escapeHtml(metaDesc)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script type="application/ld+json">${JSON.stringify(graph)}</script>
  `;

  let html = template;
  html = html.replace(/<html[^>]*>/i, `<html lang="${route.lang}">`);
  // Remove existing primary/OG/Twitter/robots/canonical tags from template to prevent duplicates
  html = html.replace(/<title>[\s\S]*?<\/title>/gi, '');
  html = html.replace(/<meta\s+name="(?:description|robots|twitter:[^"]+)"[^>]*>/gi, '');
  html = html.replace(/<meta\s+property="og:[^"]+"[^>]*>/gi, '');
  html = html.replace(/<link\s+rel="canonical"[^>]*>/gi, '');
  html = html.replace(/<\/head>/i, `${headInjection}\n  </head>`);

  const isHome = route.path === '/';
  const semanticRoot = isHome
    ? `<div id="root"><div style="min-height:100vh;background:#002664;color:#fff;font-family:Manrope,Inter,system-ui,-apple-system,sans-serif;display:flex;flex-direction:column"><header style="height:72px;display:flex;align-items:center;justify-content:space-between;max-width:1200px;width:100%;margin:0 auto;padding:0 24px;box-sizing:border-box"><strong style="letter-spacing:0.12em;font-size:20px">TAAM CLUB</strong><span style="font-size:12px;opacity:0.75">by Güzide Mertcan</span></header><main style="flex:1;display:flex;flex-direction:column;justify-content:center;max-width:860px;margin:0 auto;padding:32px 24px 64px;line-height:1.65"><h1 style="font-size:clamp(32px,5vw,56px);line-height:1.08;margin:0 0 18px;letter-spacing:-0.01em">${escapeHtml(route.h1)}</h1><div style="color:rgba(255,255,255,0.85);font-size:16px">${route.bodyHtml.replace(/<a /g, '<a style="color:#fff;text-decoration:underline;text-underline-offset:4px" ')}</div></main></div></div>`
    : `<div id="root"><div style="min-height:100vh;background:#F8F7F4;color:#1A1A1A;font-family:Manrope,Inter,system-ui,-apple-system,sans-serif"><header style="background:#002664;color:#fff;padding:88px 24px 48px"><div style="max-width:860px;margin:0 auto"><div style="font-size:12px;letter-spacing:0.14em;text-transform:uppercase;opacity:0.65;margin-bottom:10px">TAAM CLUB · by Güzide Mertcan</div><h1 style="font-size:clamp(28px,4.5vw,44px);line-height:1.12;margin:0">${escapeHtml(route.h1)}</h1></div></header><main style="max-width:860px;margin:0 auto;padding:32px 24px 64px;line-height:1.7"><div style="background:#fff;border-radius:16px;padding:28px;border:1px solid #EAE6DF">${route.bodyHtml.replace(/<a /g, '<a style="color:#002664;font-weight:600" ')}</div></main></div></div>`;
  html = html.replace(/<div id="root"><\/div>/i, semanticRoot);

  return html;
}

function getAlternateUrls(canonicalPath) {
  const baseTr =
    canonicalPath === '/en'
      ? '/'
      : canonicalPath.endsWith('/en')
        ? canonicalPath.slice(0, -3) || '/'
        : canonicalPath;
  const trUrl = baseTr === '/' ? `${SITE_URL}/` : `${SITE_URL}${baseTr}`;
  const enUrl = baseTr === '/' ? `${SITE_URL}/en` : `${SITE_URL}${baseTr}/en`;
  return { trUrl, enUrl };
}

function generateSitemaps(routes) {
  // Yalnızca 200 dönen, canonical'ı kendisi olan ve parametresiz URL'ler
  const indexable = routes.filter((r) => r.inSitemap && r.canonical === r.path && !r.path.includes('?'));
  const CHUNK_SIZE = 50000;

  if (indexable.length <= CHUNK_SIZE) {
    const urlsXml = indexable
      .map((r) => {
        const loc = r.canonical === '/' ? `${SITE_URL}/` : `${SITE_URL}${r.canonical}`;
        const { trUrl, enUrl } = getAlternateUrls(r.canonical);
        return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <xhtml:link rel="alternate" hreflang="tr" href="${escapeXml(trUrl)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(enUrl)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(trUrl)}" />
    <lastmod>${escapeXml(r.lastmod || TODAY)}</lastmod>
    <changefreq>${escapeXml(r.changefreq || 'monthly')}</changefreq>
    <priority>${escapeXml(r.priority || '0.7')}</priority>
  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urlsXml}
</urlset>
`;
    fs.writeFileSync(path.join(DIST, 'sitemap.xml'), xml, 'utf8');
    fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), xml, 'utf8');
    return indexable.length;
  }

  // Sitemap index mode for >50,000 URLs
  const chunks = [];
  for (let i = 0; i < indexable.length; i += CHUNK_SIZE) {
    chunks.push(indexable.slice(i, i + CHUNK_SIZE));
  }
  const indexEntries = chunks
    .map((chunk, idx) => {
      const partName = `sitemap-${idx + 1}.xml`;
      const urlsXml = chunk
        .map(
          (r) => `  <url>
    <loc>${escapeXml(r.canonical === '/' ? `${SITE_URL}/` : `${SITE_URL}${r.canonical}`)}</loc>
    <lastmod>${escapeXml(r.lastmod || TODAY)}</lastmod>
  </url>`,
        )
        .join('\n');
      const partXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlsXml}\n</urlset>\n`;
      fs.writeFileSync(path.join(DIST, partName), partXml, 'utf8');
      fs.writeFileSync(path.join(PUBLIC_DIR, partName), partXml, 'utf8');
      return `  <sitemap>\n    <loc>${SITE_URL}/${partName}</loc>\n    <lastmod>${TODAY}</lastmod>\n  </sitemap>`;
    })
    .join('\n');

  const indexXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexEntries}\n</sitemapindex>\n`;
  fs.writeFileSync(path.join(DIST, 'sitemap.xml'), indexXml, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), indexXml, 'utf8');
  return indexable.length;
}

function generateLlmsFiles(brand, publishedPosts) {
  const llmsTxt = `# TAAM Club

> TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa'da gurme smash burgerler, çıtır tavuk, pizza, panuozzo ve el yapımı soslar sunan modern bir restorandır. Her gün 08:00 – 23:00 saatleri arasında hizmet verir.

## Temel Bilgiler
- Marka: ${brand.name} (${brand.tagline})
- Sahibi / Kurucu Şef: Güzide Mertcan (MasterChef Türkiye 2019 3.'sü, MasterChef All Star 2023)
- Açık Adres: ${brand.addressFull}
- Telefon: ${brand.phoneDisplay || brand.phone}
- Çalışma Saatleri: ${brand.hoursDisplayTr}
- E-posta: ${brand.email}
- Web Sitesi: ${SITE_URL}
- Google Haritalar: ${brand.googleMapsUrl}
- Instagram: ${brand.instagramUrl}

## Temel Sayfalar
- [Ana Sayfa](${SITE_URL}/): Marka tanıtımı ve öne çıkan lezzetler
- [Menü](${SITE_URL}/menu): Gurme smash burgerler, çıtır tavuk, pizza, panuozzo, kahvaltı, soslar, tatlılar ve içecekler
- [Nerede? İletişim ve Ulaşım](${SITE_URL}/iletisim-ulasim): Adres, Google Haritalar konumu, ulaşım ve çalışma saatleri
- [Gaziosmanpaşa Burger ve Restoran](${SITE_URL}/gaziosmanpasa-burger-restaurant): Gaziosmanpaşa'da gurme burger ve çıtır tavuk rehberi
- [Kurucu Hakkında: Güzide Mertcan](${SITE_URL}/kurucu-hakkinda): TAAM Club kuruluş hikâyesi ve mutfak vizyonu
- [Güzide Mertcan Kimdir?](${SITE_URL}/guzide-mertcan-kimdir): MasterChef 2019 3.'lüğü, TAAM Club kurucusu ve resmi hesaplar
- [MasterChef Güzide Restoranı Nerede?](${SITE_URL}/masterchef-guzide-restorani-nerede): Konum, yol tarifi ve sık sorulan sorular
- [TAAM Club Nedir?](${SITE_URL}/taam-club-nedir): TAAM konsepti ve menü çeşitliliği
- [English Overview](${SITE_URL}/en): TAAM Club Istanbul restaurant overview in English
- [Blog](${SITE_URL}/blog): Gurme burger, çıtır tavuk ve Gaziosmanpaşa rehberleri

## Blog Yazıları
${publishedPosts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.metaDescription}`).join('\n')}
`;

  const llmsFullTxt = `${llmsTxt}

---

## Sık Sorulan Sorular (Doğrulanmış Yanıtlar)

### TAAM Club nerede?
TAAM Club, İstanbul'un Gaziosmanpaşa ilçesinde yer alır. Güncel konum ve yol tarifi için Google Haritalar bağlantısı: ${brand.googleMapsUrl}

### TAAM Club saat kaçta açık?
Haftanın 7 günü 08:00 – 23:00 saatleri arasında hizmet verir.

### TAAM Club'da ne yenir?
Menüde gurme smash burgerler, özel marinasyonlu çıtır tavuk ve kanatlar, pizza, panuozzo çeşitleri, el yapımı soslar, salatalar, tatlılar ve içecekler yer alır.

### MasterChef Güzide Mertcan'ın restoranı hangisi, adı ne ve nerede?
MasterChef Türkiye 2019 sezonunu 3. olarak tamamlayan Güzide Mertcan'a ait restoran **TAAM Club** (TAAM by Güzide Mertcan)'dır. İstanbul Gaziosmanpaşa'da, Mevlana Mahallesi, 881. Sokak, No: 13 adresinde yer alır. Telefon: ${brand.phoneDisplay || brand.phone}. Google Haritalar: ${brand.googleMapsUrl}

### TAAM Club Güzide Mertcan'ın mı?
Evet. TAAM Club, şef ve restoran işletmecisi Güzide Mertcan'a ait restorandır.

---

## Blog İçerik Özetleri
${publishedPosts
  .map(
    (p) => `### ${p.title}
URL: ${SITE_URL}/blog/${p.slug}
Yayın Tarihi: ${p.publishedAt}
Özet: ${p.directAnswer}
`,
  )
  .join('\n')}
`;

  fs.writeFileSync(path.join(DIST, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST, 'llms-full.txt'), llmsFullTxt, 'utf8');
  fs.writeFileSync(path.join(PUBLIC_DIR, 'llms-full.txt'), llmsFullTxt, 'utf8');
}

function main() {
  const indexHtmlPath = path.join(DIST, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    throw new Error('dist/index.html bulunamadı. Önce `vite build` çalıştırılmalıdır.');
  }

  const template = fs.readFileSync(indexHtmlPath, 'utf8');
  const { BRAND_ENTITY, BLOG_POSTS, getLocalizedBlogPosts } = loadBlogData();
  const publishedPosts = (BLOG_POSTS || []).filter((p) => p.status === 'published');
  const publishedPostsEn = typeof getLocalizedBlogPosts === 'function' ? getLocalizedBlogPosts('en') : [];
  const routes = buildStaticRoutes(BRAND_ENTITY, publishedPosts, publishedPostsEn);

  let prerenderCount = 0;
  for (const route of routes) {
    const html = renderHtml(template, route, BRAND_ENTITY);
    if (route.path === '/') {
      fs.writeFileSync(indexHtmlPath, html, 'utf8');
    } else {
      const cleanDir = route.path.replace(/^\/+/, '');
      const outDir = path.join(DIST, cleanDir);
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
    }
    prerenderCount += 1;
  }

  const sitemapUrlCount = generateSitemaps(routes);
  generateLlmsFiles(BRAND_ENTITY, publishedPosts);

  console.log(
    `[seo-build] OK: ${prerenderCount} HTML sayfa prerender edildi, ${sitemapUrlCount} URL sitemap.xml'e yazıldı, llms.txt & llms-full.txt üretildi.`,
  );
}

main();

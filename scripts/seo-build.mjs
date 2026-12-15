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

function loadTsModule(relPath) {
  const fullPath = path.join(ROOT, relPath);
  const source = fs.readFileSync(fullPath, 'utf8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function('exports', 'module', transpiled);
  fn(mod.exports, mod);
  return mod.exports;
}

function loadBlogData() {
  return loadTsModule('src/features/blog/posts.ts');
}

function loadDemoCatalog() {
  return loadTsModule('src/data/demo.ts');
}

function loadCategorySeoData() {
  return loadTsModule('src/features/seo-pages/menuCategoriesData.ts');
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
      'MasterChef Türkiye 2019 3.\'sü Güzide Mertcan\'a ait TAAM Club (Taam by Güzide Mertcan); İstanbul Gaziosmanpaşa Mevlana Mahallesi TEM Cadde AVM\'de gurme smash burgerler, çıtır & çevirme tavuk, taş fırın pizza, panuozzo ve kahvaltı sunan modern restorandır.',
    founder: {
      '@type': 'Person',
      '@id': `${SITE_URL}/kurucu-hakkinda#person`,
      name: 'Güzide Mertcan',
      url: `${SITE_URL}/kurucu-hakkinda`,
      image: `${SITE_URL}/images/founder/guzide-mertcan-2.jpg`,
      jobTitle: 'Kurucu Şef, Restoran İşletmecisi ve Yazar',
      sameAs: [
        'https://www.instagram.com/guzidemertcan/?hl=tr',
        'https://www.youtube.com/@Guzide_Mertcan',
        'https://eksisozluk.com/guzide-mertcan--6165025',
        'https://www.cnnturk.com/magazin/masterchef-guzide-kimdir-guzide-mertcan-kac-yasinda-guzide-mertcan-restorani-nerede-1747391',
        'https://www.milligazete.com.tr/guzide-mertcan-kimdir-kac-yasinda-nereli-guzide-mertcanin-yeni-meslegi-ne-masterchefte-kacinci-olmustu',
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
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 41.0663,
      longitude: 28.9126,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '10:00',
        closes: '22:00',
      },
    ],
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/iletisim-ulasim`,
        actionPlatform: ['http://schema.org/DesktopWebPlatform', 'http://schema.org/MobileWebPlatform'],
      },
      result: {
        '@type': 'FoodEstablishmentReservation',
        name: 'TAAM Club Masa Rezervasyonu',
      },
    },
    sameAs: [brand.instagramUrl, brand.googleMapsUrl],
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

function buildStaticRoutes(brand, publishedPosts) {
  const { demoCategories = [], demoProducts = [] } = loadDemoCatalog();
  const { MENU_CATEGORY_SEO_PAGES = [] } = loadCategorySeoData();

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
        'TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa\'da gurme smash burgerler, çıtır tavuk ve el yapımı soslar sunar. Her gün 10:00–22:00.',
      h1: 'TAAM Club — İstanbul Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk Restoranı',
      bodyHtml: `
        <p>TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa'da gurme smash burgerler, çıtır tavuk çeşitleri, taş fırın panuozzo ve el yapımı soslar sunan modern bir restorandır. Her gün 10:00 – 22:00 saatleri arasında hizmet verir.</p>
        <section>
          <h2>Öne Çıkan Sayfalar</h2>
          <ul>
            <li><a href="/menu">TAAM Club Menü</a></li>
            <li><a href="/iletisim-ulasim">TAAM Club Nerede? Adres, Harita ve Ulaşım</a></li>
            <li><a href="/gaziosmanpasa-burger-restaurant">Gaziosmanpaşa Gurme Burger ve Restoran Rehberi</a></li>
            <li><a href="/kurucu-hakkinda">Kurucu Hakkında: Güzide Mertcan</a></li>
            <li><a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a></li>
            <li><a href="/masterchef-guzide-restorani-nerede">MasterChef Güzide Mertcan'ın Restoranı Nerede?</a></li>
            <li><a href="/guzide-mertcan">Güzide Mertcan ve TAAM Club</a></li>
            <li><a href="/hakkimizda">TAAM Club Nedir? Hakkımızda</a></li>
            <li><a href="/blog">TAAM Club Blog</a></li>
            <li><a href="/en">TAAM Club Istanbul (English)</a></li>
          </ul>
        </section>
      `,
      extraSchema: [],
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
        <p>TAAM Club (Taam by Güzide Mertcan) Gaziosmanpaşa TEM Cadde AVM güncel menü ve fiyatları aşağıda düz metin olarak yer almaktadır. Her gün 10:00 – 22:00 saatleri arasında hizmet veriyoruz. Telefon: <a href="tel:+905393891537">0539 389 15 37</a> · <a href="/iletisim-ulasim">Adres ve Yol Tarifi</a>.</p>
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
    ...MENU_CATEGORY_SEO_PAGES.map((cat) => {
      const items = demoProducts.filter((p) => p.category_id === cat.categoryId && p.is_active);
      return {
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
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong> ürünlerini online paket servis olarak <strong>Yemeksepeti</strong> ve <strong>Trendyol Yemek</strong> üzerinden her gün 10:00 – 22:00 saatleri arasında sipariş verebilirsiniz.</p>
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
        'TAAM Club İstanbul Gaziosmanpaşa\'dadır. Her gün 10:00–22:00 açık. Google Haritalar konumu, toplu taşıma ulaşımı ve iletişim bilgileri.',
      h1: 'TAAM Club Nerede? Adres, Harita ve Ulaşım Rehberi',
      bodyHtml: `
        <p><strong>Kısa yanıt:</strong> TAAM Club, İstanbul Gaziosmanpaşa'da yer alan gurme burger ve çıtır tavuk restoranıdır. Her gün 10:00 – 22:00 saatleri arasında açıktır.</p>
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
                text: 'TAAM Club haftanın 7 günü 10:00 – 22:00 saatleri arasında hizmet verir.',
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
        'TAAM Club İstanbul Gaziosmanpaşa\'dadır. Her gün 10:00–22:00 açık. Google Haritalar konumu ve ulaşım rehberi.',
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
        'İstanbul Gaziosmanpaşa\'da gurme smash burger, çıtır tavuk ve el yapımı soslar arayanlar için TAAM Club rehberi. Her gün 10:00–22:00.',
      h1: 'Gaziosmanpaşa Gurme Burger ve Çıtır Tavuk Restoranı — TAAM Club',
      bodyHtml: `
        <p>Gaziosmanpaşa'da taze çekilmiş etle hazırlanan smash burger, özel marinasyonlu çıtır tavuk ve el yapımı soslar arayanlar için TAAM Club, her gün 10:00 – 22:00 saatleri arasında hizmet verir.</p>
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
        <p><strong>Kısa yanıt:</strong> MasterChef Türkiye 2019 sezonunu 3. olarak tamamlayan Güzide Mertcan'a ait restoran <strong>TAAM Club</strong>'dır. İstanbul Gaziosmanpaşa'da, <strong>Mevlana Mahallesi, 881. Sokak, No: 13</strong> adresinde her gün 10:00 – 22:00 saatleri arasında hizmet verir.</p>
        <h2>Hızlı Bilgiler</h2>
        <ul>
          <li>Restoran Adı: TAAM Club (by Güzide Mertcan)</li>
          <li>Sahibi / Kurucu Şef: Güzide Mertcan (MasterChef Türkiye 2019 — 3.'lük, MasterChef All Star 2023)</li>
          <li>Açık Adres: ${escapeHtml(brand.addressFull)}</li>
          <li>Telefon: ${escapeHtml(brand.phoneDisplay || brand.phone)}</li>
          <li>Çalışma Saatleri: ${escapeHtml(brand.hoursDisplayTr)}</li>
          <li>Google Haritalar: <a href="${escapeHtml(brand.googleMapsUrl)}">Yol Tarifi Al</a></li>
        </ul>
        <p>Doğrudan yol tarifi için <a href="/iletisim-ulasim">İletişim ve Ulaşım</a> sayfasını, Güzide Mertcan biyografisi için <a href="/guzide-mertcan">Güzide Mertcan &amp; TAAM Club</a> sayfasını, ürün çeşitleri için <a href="/menu">Menü</a> sayfasını inceleyebilirsiniz.</p>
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
                text: `MasterChef Türkiye 2019 yarışmacısı Güzide Mertcan'ın restoranı TAAM Club, İstanbul Gaziosmanpaşa Mevlana Mahallesi, 881. Sokak, No: 13 adresindedir ve her gün 10:00 – 22:00 saatleri arasında açıktır.`,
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
      title: 'Kurucu Hakkında: Güzide Mertcan | TAAM Club',
      description:
        'TAAM Club kurucusu Güzide Mertcan: MasterChef 2019 3.\'lüğü, TEM Cadde AVM Gaziosmanpaşa restoran konsepti, Bal Kabaklı Cheesecake romanı ve resmi hesapları.',
      h1: 'Kurucu Hakkında: Güzide Mertcan — TAAM Club',
      bodyHtml: `
        <p><strong>Güzide Mertcan</strong>, 2 Nisan 1988'de İzmir'de doğmuş; <strong>MasterChef Türkiye 2019</strong> ile tanındıktan sonra kariyerini restoran işletmeciliği (<strong>TAAM Club</strong>), içerik üreticiliği ve yazarlıkla genişletmiş bir isimdir.</p>
        <h2>Eğitimi ve MasterChef Serüveni</h2>
        <p>Manisa Celal Bayar Üniversitesi Peyzaj Bölümü mezunudur. Uzman estetisyenlik eğitiminin ardından mutfak tutkusunu profesyonel alana taşıyarak TV8 MasterChef Türkiye 2019 sezonunu 3. sırada tamamlamış, 2023 MasterChef All Star kadrosunda yeniden yarışmıştır.</p>
        <h2>TAAM Club ve İlk Romanı "Bal Kabaklı Cheesecake"</h2>
        <p>İstanbul Gaziosmanpaşa'da (TEM Cadde AVM / Mevlana Mahallesi) gastro-market, restoran ve cafe &amp; bakery konseptlerini bir araya getiren TAAM Club'ı kurmuştur. Ayrıca Ephesus Yayınları etiketiyle "Bal Kabaklı Cheesecake" adlı ilk romanını yayımlamıştır. DOF Robotik kurucusu Mustafa Mertcan ile evlidir ve üç çocuk annesidir.</p>
        <h2>Resmi Hesaplar ve Basında Güzide Mertcan</h2>
        <ul>
          <li><a href="https://www.instagram.com/guzidemertcan/?hl=tr">Instagram (@guzidemertcan)</a></li>
          <li><a href="https://www.youtube.com/@Guzide_Mertcan">YouTube (@Guzide_Mertcan)</a></li>
          <li><a href="https://eksisozluk.com/guzide-mertcan--6165025">Ekşi Sözlük — Güzide Mertcan</a></li>
          <li><a href="https://www.cnnturk.com/magazin/masterchef-guzide-kimdir-guzide-mertcan-kac-yasinda-guzide-mertcan-restorani-nerede-1747391">CNN Türk — MasterChef Güzide &amp; Restoranı</a></li>
          <li><a href="https://www.milligazete.com.tr/guzide-mertcan-kimdir-kac-yasinda-nereli-guzide-mertcanin-yeni-meslegi-ne-masterchefte-kacinci-olmustu">Milli Gazete — Biyografi</a></li>
        </ul>
        <p><a href="/guzide-mertcan-kimdir">Güzide Mertcan Kimdir?</a> · <a href="/masterchef-guzide-restorani-nerede">Restoran Nerede?</a> · <a href="/menu">TAAM Club Menü</a></p>
      `,
      extraSchema: [
        {
          '@type': 'ProfilePage',
          url: `${SITE_URL}/kurucu-hakkinda`,
          name: 'Kurucu Hakkında: Güzide Mertcan | TAAM Club',
          mainEntity: { '@id': `${SITE_URL}/kurucu-hakkinda#person` },
        },
        {
          '@type': 'Book',
          name: 'Bal Kabaklı Cheesecake',
          author: { '@id': `${SITE_URL}/kurucu-hakkinda#person` },
          publisher: { '@type': 'Organization', name: 'Ephesus Yayınları' },
          inLanguage: 'tr-TR',
        },
      ],
    },
    {
      path: '/guzide-mertcan-kimdir',
      canonical: '/kurucu-hakkinda',
      lang: 'tr',
      inSitemap: false,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      ogType: 'article',
      ogImage: `${SITE_URL}/images/founder/guzide-mertcan-3.jpg`,
      title: 'Güzide Mertcan Kimdir? Yaşı, MasterChef 2019 & TAAM Club',
      description:
        'Güzide Mertcan kimdir, kaç yaşında, nereli, eşi kim ve restoranı nerede? MasterChef 2019 3.\'lüğü, Bal Kabaklı Cheesecake romanı ve TAAM Club rehberi.',
      h1: 'Güzide Mertcan Kimdir? Biyografi ve Sık Sorulan Sorular',
      bodyHtml: `
        <p><strong>Kısa yanıt:</strong> 2 Nisan 1988 İzmir doğumlu Güzide Mertcan; Manisa Celal Bayar Üniversitesi Peyzaj Bölümü mezunu, MasterChef Türkiye 2019 3.'sü, MasterChef All Star (2023) yarışmacısı, İstanbul Gaziosmanpaşa'daki <strong>TAAM Club</strong> restoranının kurucusu ve Ephesus Yayınları'ndan çıkan <em>"Bal Kabaklı Cheesecake"</em> romanının yazarıdır.</p>
        <ul>
          <li><a href="/kurucu-hakkinda">Kurucu Hakkında Tam Sayfa</a></li>
          <li><a href="/masterchef-guzide-restorani-nerede">MasterChef Güzide Restoranı Nerede?</a></li>
          <li><a href="https://www.instagram.com/guzidemertcan/?hl=tr">Instagram (@guzidemertcan)</a></li>
          <li><a href="https://www.youtube.com/@Guzide_Mertcan">YouTube (@Guzide_Mertcan)</a></li>
        </ul>
      `,
      extraSchema: [
        {
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: 'Güzide Mertcan kimdir, kaç yaşında ve nereli?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Güzide Mertcan, 2 Nisan 1988 İzmir doğumludur. Manisa Celal Bayar Üniversitesi Peyzaj Bölümü mezunudur, MasterChef 2019 3.\'sü ve İstanbul Gaziosmanpaşa\'daki TAAM Club restoranının kurucusudur.',
              },
            },
            {
              '@type': 'Question',
              name: 'Güzide Mertcan\'ın kitabı nedir?',
              acceptedAnswer: {
                '@type': 'Answer',
                text: 'Ephesus Yayınları etiketiyle yayımlanan "Bal Kabaklı Cheesecake" adlı ilk romanıdır.',
              },
            },
          ],
        },
      ],
    },
    {
      path: '/guzide-mertcan',
      canonical: '/kurucu-hakkinda',
      lang: 'tr',
      inSitemap: false,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'Güzide Mertcan ve TAAM Club | MasterChef 2019 Restoranı',
      description:
        'MasterChef Türkiye 2019 3.\'sü Güzide Mertcan\'a ait TAAM Club restoranı: biyografi, mutfak vizyonu, Gaziosmanpaşa adres ve menü bilgileri.',
      h1: 'Güzide Mertcan ve TAAM Club',
      bodyHtml: `
        <p><strong>Güzide Mertcan</strong> (d. 2 Nisan 1988, İzmir), Celal Bayar Üniversitesi mezunu, TV8 <strong>MasterChef Türkiye 2019</strong> sezonunu 3. olarak tamamlayan, 2023 MasterChef All Star’da yer alan ve "Bal Kabaklı Cheesecake" kitabının yazarı olan şef ve işletmecidir. İstanbul Gaziosmanpaşa Mevlana Mahallesi’ndeki <strong>TAAM Club</strong> restoranı Güzide Mertcan’a aittir.</p>
        <p>Konum bilgileri için <a href="/masterchef-guzide-restorani-nerede">MasterChef Güzide Restoranı Nerede?</a> sayfasını, menü için <a href="/menu">Menü</a> sayfasını ziyaret edebilirsiniz.</p>
      `,
      extraSchema: [
        {
          '@type': 'Person',
          name: 'Güzide Mertcan',
          birthDate: '1988-04-02',
          jobTitle: 'Kurucu Şef, Restoran Sahibi ve Yazar',
          url: `${SITE_URL}/guzide-mertcan`,
          worksFor: { '@id': `${SITE_URL}/#organization` },
          affiliation: { '@id': `${SITE_URL}/#organization` },
        },
      ],
    },
    {
      path: '/hakkimizda',
      canonical: '/hakkimizda',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.8',
      changefreq: 'monthly',
      title: 'TAAM Club Nedir? Hakkımızda ve Temel Bilgiler',
      description:
        'TAAM Club hakkında temel bilgiler: İstanbul Gaziosmanpaşa konumu, mutfak felsefesi, çalışma saatleri ve resmi kanallar.',
      h1: 'TAAM Club Nedir? Hakkımızda',
      bodyHtml: `
        <p>TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa'da faaliyet gösteren, gurme smash burgerler, çıtır tavuk, taş fırın lezzetleri ve el yapımı soslara odaklanan modern bir restorandır.</p>
        <ul>
          <li>Konum: İstanbul, Gaziosmanpaşa</li>
          <li>Çalışma Saatleri: Her gün 10:00 – 22:00</li>
          <li>Web: https://www.taamclub.com</li>
          <li>Instagram: @taamclub</li>
        </ul>
      `,
      extraSchema: [],
    },
    {
      path: '/taam-club-nedir',
      canonical: '/hakkimizda',
      lang: 'tr',
      inSitemap: false,
      lastmod: TODAY,
      title: 'TAAM Club Nedir? Hakkımızda ve Temel Bilgiler',
      description: 'TAAM Club hakkında temel bilgiler ve resmi kanallar.',
      h1: 'TAAM Club Nedir?',
      bodyHtml: '<p>TAAM Club hakkında detaylı bilgi için <a href="/hakkimizda">Hakkımızda</a> sayfasını ziyaret edin.</p>',
      extraSchema: [],
    },
    {
      path: '/about',
      canonical: '/about',
      lang: 'tr',
      inSitemap: true,
      lastmod: TODAY,
      priority: '0.85',
      changefreq: 'monthly',
      title: 'MasterChef Güzide Restoranı Nerede? | TAAM by Güzide Mertcan',
      description:
        "MasterChef Güzide Mertcan'ın restoranı TAAM Club (Taam by Güzide Mertcan), Gaziosmanpaşa TEM Cadde AVM'de. Her gün 10:00–22:00 açık; adres, ulaşım ve menü.",
      h1: "TAAM by Güzide Mertcan — MasterChef Güzide'nin Restoranı Nerede?",
      bodyHtml: `
        <p><strong>MasterChef Güzide Mertcan'ın restoranı TAAM Club (Taam by Güzide Mertcan)</strong>, İstanbul Gaziosmanpaşa'da Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde yer almaktadır.</p>
        <ul>
          <li>Adres: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)</li>
          <li>Çalışma Saatleri: Her gün 10:00 – 22:00</li>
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
      title: 'About TAAM Club by Güzide Mertcan | Location, Story & Menu',
      description:
        'TAAM Club by MasterChef Güzide Mertcan in Gaziosmanpaşa, Istanbul (TEM Cadde AVM). Open daily 10:00–22:00. Story, address, directions, and menu.',
      h1: 'About TAAM Club by Güzide Mertcan',
      bodyHtml:
        '<p>TAAM Club by MasterChef Güzide Mertcan is located at Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa, Istanbul (TEM Cadde AVM). Open daily 10:00–22:00. Phone: +90 539 389 15 37.</p><p><a href="/menu/en">View Full Menu</a> · <a href="/contact/en">Directions &amp; Contact</a></p>',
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
        '<p>Explore TAAM Club by Güzide Mertcan menu in Gaziosmanpaşa, Istanbul (TEM Cadde AVM): Smash Burgers, Crispy Chicken, Rotisserie Chicken, Stone-Oven Pizza, Panuozzo, Breakfast, and Salad Bar.</p><p><a href="/menu">Turkish Full Menu &amp; Price List</a> · <a href="/contact/en">Address &amp; Hours</a></p>',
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
      title: 'TAAM Club Contact & Directions | Address, Hours & Phone',
      description:
        'TAAM Club by Güzide Mertcan in Gaziosmanpaşa (TEM Cadde AVM), Istanbul. Address, Google Maps directions, parking, daily 10:00–22:00 hours, phone +90 539 389 15 37.',
      h1: 'Contact TAAM Club Istanbul',
      bodyHtml:
        '<p>Address: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa, Istanbul (TEM Cadde AVM). Hours: Daily 10:00–22:00. Phone: <a href="tel:+905393891537">+90 539 389 15 37</a>. Email: info@taamclub.com.</p>',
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
      title: 'TAAM Club Franchise Application | Restaurant & Food Partnership',
      description:
        'Apply for a TAAM Club (by Güzide Mertcan) restaurant franchise. Fast 30-second pre-application for food & hospitality investors. Terms shared after preliminary review.',
      h1: 'TAAM Club Franchise & Partnership',
      bodyHtml:
        '<p>TAAM Club (by Güzide Mertcan) welcomes franchise and restaurant partnership applications across Istanbul and Turkey. Investment and franchise terms are shared after preliminary evaluation. Contact: <a href="mailto:info@taamclub.com">info@taamclub.com</a>.</p>',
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
        'Order TAAM Club (by Güzide Mertcan) online via Yemeksepeti and Trendyol Yemek. Daily 10:00–22:00 delivery & takeaway in Istanbul.',
      h1: 'TAAM Club Online Order',
      bodyHtml:
        '<p>Order TAAM Club online via <a href="https://yemek.go.link/gM56E">Yemeksepeti</a> or <a href="https://tgoyemek.com/restoranlar/495028#smash-burger">Trendyol Yemek</a>. Open daily 10:00–22:00.</p>',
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
        'Join the TAAM Club team in Gaziosmanpaşa, Istanbul. Open kitchen, stone-oven pizza, barista, and service positions.',
      h1: 'Careers at TAAM Club',
      bodyHtml:
        '<p>Join the TAAM Club team in Istanbul. Send your application through our careers page or email info@taamclub.com.</p>',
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
        'TAAM Club (by Güzide Mertcan) is a gourmet burger and crispy chicken restaurant in Gaziosmanpaşa, Istanbul. Open daily 10:00–22:00.',
      h1: 'TAAM Club Istanbul — Gourmet Burgers & Crispy Chicken',
      bodyHtml: `
        <p><strong>Quick Answer:</strong> TAAM Club (by Güzide Mertcan) is a modern gourmet burger and crispy chicken restaurant located in Gaziosmanpaşa, Istanbul. Open daily from 10:00 to 22:00.</p>
        <ul>
          <li>Location: Gaziosmanpaşa, Istanbul, Turkey</li>
          <li>Hours: Every day, 10:00 – 22:00</li>
          <li>Specialties: Smash burgers, crispy chicken, panuozzo, house-made sauces</li>
        </ul>
      `,
      extraSchema: [],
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
        'TAAM Club (Taam by Güzide Mertcan) Gaziosmanpaşa TEM Cadde AVM adres, harita, otopark, 10:00–22:00 çalışma saatleri ve 0539 389 15 37 telefon bilgileri.',
      h1: 'TAAM Club İletişim — Adres, Yol Tarifi, Saatler ve Telefon',
      bodyHtml: `
        <p><strong>TAAM Club (Taam by Güzide Mertcan)</strong>, İstanbul Gaziosmanpaşa'da Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM) adresinde her gün 10:00 – 22:00 saatleri arasında hizmet verir.</p>
        <ul>
          <li>Açık Adres: Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)</li>
          <li>Telefon: <a href="tel:+905393891537">0539 389 15 37</a></li>
          <li>E-posta: info@taamclub.com</li>
          <li>Çalışma Saatleri: Pazartesi – Pazar 10:00 – 22:00</li>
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
  ];

  // Add every published blog post
  for (const post of publishedPosts) {
    const sectionsHtml = post.sections
      .map(
        (sec) => `
          <section>
            <h2>${escapeHtml(sec.heading)}</h2>
            ${sec.paragraphs.map((para) => `<p>${escapeHtml(para)}</p>`).join('\n')}
            ${sec.bullets ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
          </section>
        `,
      )
      .join('\n');

    const faqHtml =
      post.faq && post.faq.length > 0
        ? `<section><h2>Sık Sorulan Sorular</h2>${post.faq
            .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`)
            .join('')}</section>`
        : '';

    const extraSchema = [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.metaDescription,
        image: post.image,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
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
          <p><strong>Özet:</strong> ${escapeHtml(post.directAnswer)}</p>
          ${sectionsHtml}
          ${faqHtml}
          <p><a href="/blog">Tüm Blog Yazıları</a> · <a href="/menu">TAAM Club Menü</a> · <a href="/iletisim-ulasim">Ulaşım ve Adres</a></p>
        </article>
      `,
      extraSchema,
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

function generateSitemaps(routes) {
  const indexable = routes.filter((r) => r.inSitemap);
  const CHUNK_SIZE = 50000;

  if (indexable.length <= CHUNK_SIZE) {
    const urlsXml = indexable
      .map(
        (r) => `  <url>
    <loc>${escapeXml(r.canonical === '/' ? `${SITE_URL}/` : `${SITE_URL}${r.canonical}`)}</loc>
    <lastmod>${escapeXml(r.lastmod || TODAY)}</lastmod>
    <changefreq>${escapeXml(r.changefreq || 'monthly')}</changefreq>
    <priority>${escapeXml(r.priority || '0.7')}</priority>
  </url>`,
      )
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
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

> TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa'da gurme smash burgerler, çıtır tavuk, taş fırın panuozzo ve el yapımı soslar sunan modern bir restorandır. Her gün 10:00 – 22:00 saatleri arasında hizmet verir.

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
- [Menü](${SITE_URL}/menu): Gurme smash burgerler, çıtır tavuk, taş fırın lezzetleri, soslar, tatlılar ve içecekler
- [Nerede? İletişim ve Ulaşım](${SITE_URL}/iletisim-ulasim): Adres, Google Haritalar konumu, toplu taşıma ve çalışma saatleri
- [Gaziosmanpaşa Burger ve Restoran](${SITE_URL}/gaziosmanpasa-burger-restaurant): Gaziosmanpaşa'da gurme burger ve çıtır tavuk rehberi
- [Kurucu Hakkında: Güzide Mertcan](${SITE_URL}/kurucu-hakkinda): Güzide Mertcan biyografisi, MasterChef 2019 3.'lüğü, TAAM Club konsepti, "Bal Kabaklı Cheesecake" romanı ve resmi hesaplar
- [Güzide Mertcan Kimdir?](${SITE_URL}/guzide-mertcan-kimdir): Yaşı, eğitimi, eşi, MasterChef serüveni ve TAAM Club hakkında sık sorulan sorular
- [MasterChef Güzide Restoranı Nerede?](${SITE_URL}/masterchef-guzide-restorani-nerede): Konum, yol tarifi ve sık sorulan sorular
- [Güzide Mertcan ve TAAM Club](${SITE_URL}/guzide-mertcan): Marka ve mutfak yaklaşımı
- [Hakkımızda / TAAM Club Nedir?](${SITE_URL}/hakkimizda): Temel marka bilgileri ve resmi kanallar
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
Haftanın 7 günü 10:00 – 22:00 saatleri arasında hizmet verir.

### TAAM Club'da ne yenir?
Menüde gurme smash burgerler, özel marinasyonlu çıtır tavuk ve kanatlar, taş fırın panuozzo çeşitleri, el yapımı soslar, salatalar, tatlılar ve içecekler yer alır.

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
  const { BRAND_ENTITY, BLOG_POSTS } = loadBlogData();
  const publishedPosts = (BLOG_POSTS || []).filter((p) => p.status === 'published');
  const routes = buildStaticRoutes(BRAND_ENTITY, publishedPosts);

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

# TAAM Club — Arapça (`ar`) Dil & RTL Özellik Planı

> **Durum:** Planlandı (İleride uygulanacak — Faz 1)
> **Oluşturulma Tarihi:** 26 Aralık 2026
> **Önerilen Git Dalı:** `feat/arabic-i18n-rtl`

---

## 1. Amaç ve Stratejik Değer
- Marka adı **TAAM (طعام)** doğrudan Arapça kökenli olup "yemek, lezzet, sofra nimeti" anlamına gelir.
- İstanbul Avrupa Yakası (Gaziosmanpaşa, Başakşehir, Eyüpsultan, Arnavutköy) yerleşik Arap nüfusu, turistler ve franchise yatırımcıları için yüksek arama potansiyeli sunar (`مطعم طعام اسطنبول`, `مطعم برجر غازي عثمان باشا`, `فطور اسطنبول`, `فرنشايز مطعم تركيا`).
- **Temel Kural:** Mevcut Türkçe (`/`) ve İngilizce (`/en`) URL yapısı, canonical etiketleri ve `x-default="tr"` kuralı **hiç değiştirilmeyecektir**.

---

## 2. Faz 1 Kapsamı (Yalnızca 7 Çekirdek Sayfa — Sıfır İnce İçerik Riski)
Tüm siteye (özellikle 18 blog yazısına) bir anda `/ar` açmak yerine yalnızca ticari getirisi en yüksek çekirdek sayfalar eksiksiz, doğal Arapça ile yayınlanacaktır:

| Sayfa | TR URL | EN URL | Yeni AR URL |
|---|---|---|---|
| Ana Sayfa | `/` | `/en` | `/ar` |
| Menü & Fiyatlar | `/menu` | `/menu/en` | `/menu/ar` |
| Online Masa Rezervasyonu | `/rezervasyon` | `/rezervasyon/en` | `/rezervasyon/ar` |
| Adres & Yol Tarifi | `/iletisim-ulasim` | `/iletisim-ulasim/en` | `/iletisim-ulasim/ar` |
| İletişim | `/contact` | `/contact/en` | `/contact/ar` |
| Hakkımızda | `/about` | `/about/en` | `/about/ar` |
| Franchise Başvuru | `/franchise` | `/franchise/en` | `/franchise/ar` |

> **Blog Yazıları:** Faz 1'de bloglara `/ar` açılmayacaktır (GSC'de *"Tarandı - şu anda dizine eklenmiş değil"* riskini önlemek için). Faz 2'de yalnızca en çok trafik alan 3–5 rehber seçilerek eklenebilir.

---

## 3. Teknik Uygulama Planı

### 3.1. Dil Yönetimi & Yönlendirme
- `src/types/index.ts`: `Language = 'tr' | 'en' | 'ar'`
- `src/hooks/useLang.ts`: Dil `ar` seçildiğinde:
  - `document.documentElement.lang = 'ar'`
  - `document.documentElement.dir = 'rtl'`
  - `tr` veya `en` seçildiğinde `document.documentElement.dir = 'ltr'`
- `src/lib/langRoutes.ts`: `isArabicPath`, `stripLangPath` ve `toLocalizedPath(path, 'tr' | 'en' | 'ar')` desteği (yalnızca Faz 1'deki 7 sayfada `/ar` yönlendirmesi; diğer sayfalarda dil değiştirildiğinde `/ar` ana sayfaya veya mevcut TR/EN karşılığına güvenli geçiş).
- `src/i18n/index.ts`: `ar` çeviri kaynağı eklenmesi (UI metinleri, Navbar, Footer, Rezervasyon modalı, Franchise formu).
- `src/App.tsx`: 7 çekirdek sayfa için `/ar` route kayıtları.

### 3.2. RTL (Sağdan Sola Yazım) & Font Desteği
- `index.html`: Google Fonts üzerinden modern Arapça font (örn. **Cairo** veya **Tajawal** / **IBM Plex Sans Arabic**) yüklenmesi (`font-src` CSP zaten `https://fonts.gstatic.com` izinli).
- `src/index.css`: `[dir="rtl"]` kuralı ile Arapça font ailesi ve yön bağımlı ok/ikon (`ArrowRight`, `ArrowLeft`) hizalamaları.
- Görsel RTL kontrol edilecek bileşenler: `Navbar.tsx`, `Footer.tsx`, `HomePage.tsx`, `MenuPage.tsx`, `ReservationModal.tsx`, `FranchisePage.tsx`, `ContactPage.tsx`.

### 3.3. Menü Ürünleri (Veritabanı Seçenekleri)
İki seçenekten biri seçilecek:
1. **Seçenek A (Şema Değişikliği Olmadan Hızlı Başlangıç):** `src/features/menu/menuArTranslations.ts` sözlüğü ile mevcut 60+ menü ürünü ve 10 kategorinin Arapça isim/açıklamalarının eşleştirilmesi.
2. **Seçenek B (Admin Panelinden Yönetilebilir):** Supabase `categories` ve `products` tablolarına `name_ar` ve `description_ar` sütunlarını ekleyen yeni migration (`014_arabic_menu_columns.sql`) + Admin Panel ürün formuna Arapça alan eklenmesi.

### 3.4. SEO, Prerender & `hreflang` Kuralları
- `src/components/seo/SEOHead.tsx` ve `scripts/seo-build.mjs`:
  - Sadece Faz 1'deki 7 sayfada karşılıklı `hreflang="tr"`, `hreflang="en"`, `hreflang="ar"` ve `hreflang="x-default"` (TR) etiketleri üretilecek.
  - Prerender edilen 7 `/ar` HTML dosyası `<html lang="ar" dir="rtl">` ile üretilecek ve `sitemap.xml` içine `xhtml:link` ile eklenecek.
  - Diğer tüm sayfalarda `hreflang="ar"` **üretilmeyecek** (kırık/404 hreflang önlenir).

---

## 4. Yayın Öncesi Doğrulama Kontrol Listesi
- [ ] `git checkout -b feat/arabic-i18n-rtl` dalında çalışma (doğrudan `main` üzerine yazmama).
- [ ] Masaüstü ve mobil görünümlerde tüm 7 `/ar` sayfasının RTL (`dir="rtl"`) görsel kontrolü.
- [ ] `TR` ve `EN` sayfalarında `dir="ltr"` ve canonical/hreflang değerlerinin bozulmadığının doğrulanması.
- [ ] `npm run build` (prerender + `sitemap.xml`), `npm run lint` (0 hata/uyarı) ve `npm run test` (tüm testler yeşil).
- [ ] Canlıya alındıktan sonra GSC'de `sitemap.xml` yenileme ve `/ar` dizin kontrolü.

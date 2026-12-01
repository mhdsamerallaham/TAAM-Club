# TAAM Club — Teknik SEO, Blog & GEO Operasyon ve İzleme Rehberi

Bu rehber, `https://www.taamclub.com` için kurulan teknik SEO, prerender, otomatik sitemap, IndexNow, `llms.txt` ve Yapay Zeka Görünürlüğü (GEO) altyapısının yayın sonrası kurulum, doğrulama ve aylık izleme adımlarını içerir.

---

## 1. Onay Bekleyen Bilgiler ve Yer Tutucu (`[BURAYA_BİLGİ]` / `[BİLGİ_ONAYI_GEREKLİ]`) Listesi

Sitede uydurma bilgi yazılmaması kuralı gereği aşağıdaki alanlar yer tutucu ile bırakılmıştır. Bilgileri onaylayıp `src/features/blog/posts.ts` içindeki `BRAND_ENTITY` objesini güncellediğinizde tüm SEO sayfaları, JSON-LD şeması ve `llms.txt` otomatik güncellenir:

| Alan | Dosya / Anahtar | Mevcut Değer / Durum |
|---|---|---|
| Açık Cadde / Sokak / Kapı No | `BRAND_ENTITY.fullAddress` | `[BURAYA_BİLGİ: Mahalle, Cadde/Sokak, Kapı No, Gaziosmanpaşa / İstanbul]` |
| Posta Kodu | `BRAND_ENTITY.postalCode` | `[BURAYA_BİLGİ: 342xx]` |
| Telefon Numarası | `BRAND_ENTITY.phone` | `[BURAYA_BİLGİ: +90 (212) xxx xx xx]` |
| Kuruluş Yılı | `BRAND_ENTITY.foundingYear` | `[BURAYA_BİLGİ: Kuruluş Yılı]` |
| Toplu Taşıma / Metro / Tramvay Durağı | `BRAND_ENTITY.transitNote` | `[BURAYA_BİLGİ: En yakın tramvay/metro/otobüs durağı ve yürüme süresi]` |
| Otopark / Vale Bilgisi | `BRAND_ENTITY.parkingNote` | `[BURAYA_BİLGİ: Otopark / vale durumu]` |
| Güzide Mertcan & MasterChef Resmi Biyografi / Rol | `BRAND_ENTITY.guzideRoleNote` | `[BİLGİ_ONAYI_GEREKLİ: Kurucu / şef / marka iş birliği net unvanı]` |
| Kesin GPS Koordinatları | `SEOHead.tsx` & `scripts/seo-build.mjs` | Şu an Gaziosmanpaşa merkez (`41.0663, 28.9126`) kullanılıyor; tam kapı koordinatı ile güncellenebilir. |
| Diğer Sosyal Medya / Harita Profilleri (`sameAs`) | `BRAND_ENTITY` & `SEOHead.tsx` | TikTok, Tripadvisor, Yelp, Yemeksepeti/Getir vb. doğrulanmış profiller varsa eklenmeli. |

---

## 2. Dış Platform Kurulum Adımları (SEO + GEO)

### A. Google Search Console (GSC)
1. `https://www.taamclub.com` için **Domain Property** (`taamclub.com`) ve **URL Prefix** (`https://www.taamclub.com`) doğrulamasını yapın.
2. **Sitemaps** bölümünden `https://www.taamclub.com/sitemap.xml` adresini gönderin.
3. **URL Inspection** ile şu kritik sayfaları canlı test edin ve dizine ekleme isteyin:
   - `/`
   - `/menu`
   - `/iletisim-ulasim`
   - `/gaziosmanpasa-burger-restaurant`
   - `/masterchef-guzide-restorani-nerede`
   - `/guzide-mertcan`
   - `/hakkimizda`
   - `/en`
   - `/blog`
4. **Not:** Google'ın eski sitemap ping uç noktası kaldırılmıştır; ayrıca Google Indexing API restoran/blog sayfaları için kullanılmamalıdır. Sadece `sitemap.xml` + GSC kullanın.

### B. Google Business Profile (GBP) — Yerel SEO ve AI Harita Kaynağı
1. İşletme adı: **TAAM Club** (anahtar kelime doldurmadan).
2. Kategori: Birincil **Hamburger Restoranı** (veya **Restoran**), ikincil **Tavuk Restoranı** / **Fast Food Restoranı**.
3. Web sitesi: `https://www.taamclub.com` (UTM'siz temiz canonical URL).
4. Menü bağlantısı: `https://www.taamclub.com/menu`.
5. Çalışma saatleri: Haftanın 7 günü **10:00 – 22:00** (sitedeki JSON-LD ile birebir aynı olmalı — NAP tutarlılığı).
6. Yüksek kaliteli gerçek mekân ve ürün fotoğrafları yükleyin, müşteri yorumlarına düzenli yanıt verin.

### C. Bing Webmaster Tools & IndexNow (ChatGPT Search / Copilot Kaynağı)
1. [Bing Webmaster Tools](https://www.bing.com/webmasters) üzerinden `https://www.taamclub.com` mülkünü doğrulayın (GSC'den tek tıkla içe aktarabilirsiniz).
2. `https://www.taamclub.com/sitemap.xml` dosyasını gönderin.
3. IndexNow doğrulama dosyası zaten hazırdır: `https://www.taamclub.com/taamclub-indexnow-key.txt`.
4. Her yeni blog yazısı veya önemli sayfa güncellemesi yayınlandıktan sonra terminalden çalıştırın:
   ```bash
   npm run indexnow
   ```
   veya tek URL için:
   ```bash
   node scripts/indexnow-ping.mjs https://www.taamclub.com/blog/yeni-yazi
   ```

### D. Bing Places & Apple Business Connect (Siri / Apple Intelligence / ChatGPT Haritalar)
1. **Bing Places for Business:** GBP verisini içe aktararak TAAM Club profilini doğrulayın (NAP ve saatler birebir aynı olmalı).
2. **Apple Business Connect:** Apple Maps üzerinde TAAM Club konumunu sahiplenin, `https://www.taamclub.com` web sitesini, çalışma saatlerini (`10:00–22:00`) ve fotoğrafları ekleyin.

### E. Cloudflare / WAF Ayarları (Kullanılıyorsa)
Eğer alan adı önünde Cloudflare varsa:
- **Bot Fight Mode / Super Bot Fight Mode** altında "Verified Bots" (Googlebot, Bingbot, Applebot, OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot) engellenmemelidir.
- **Block AI Bots** seçeneği **KAPALI** olmalıdır.

### F. AI Referrer Analitik Takibi (GA4 / Plausible / Vercel Analytics)
Aşağıdaki yönlendiren (referrer) alan adlarından gelen trafiği ayrı bir kanal grubu ("AI Search") olarak izleyin:
- `chatgpt.com` / `chat.openai.com`
- `perplexity.ai`
- `gemini.google.com`
- `copilot.microsoft.com`
- `claude.ai`

### G. Opsiyonel: Search Console API Haftalık İzleme Cron'u
Haftalık sorgu/tıklama/konum değişimlerini otomatik izlemek için Google Cloud'da bir Service Account oluşturup GSC'ye **Restricted (Read-only)** kullanıcı olarak ekleyin, ardından haftada bir çalışan GitHub Action ile `webmasters.searchanalytics.query` uç noktasından son 28 günün raporunu çekip karşılaştırın.

---

## 3. Yapay Zeka Görünürlüğü (GEO) Test Tablosu (28 Soru)

Ayda bir kez bu 28 soruyu **ChatGPT (Search açık)**, **Perplexity**, **Google AI Overviews / Gemini**, **Claude** ve **Microsoft Copilot** üzerinde test edin ve her platform için:
- **Marka anıldı mı?** (Evet / Hayır)
- **Doğru adres / saat / menü bilgisi verildi mi?** (Doğru / Eksik / Hatalı)
- **taamclub.com kaynak (citation) olarak linklendi mi?** (Evet / Hayır)

| # | Dil | Test Sorusu | Hedef Sayfa |
|---|---|---|---|
| 1 | TR | TAAM Club nerede? | `/iletisim-ulasim` |
| 2 | TR | TAAM Club saat kaçta açılıyor, kaçta kapanıyor? | `/iletisim-ulasim` |
| 3 | TR | MasterChef Güzide'nin restoranı nerede? | `/masterchef-guzide-restorani-nerede` |
| 4 | TR | MasterChef Güzide Mertcan'ın restoranının adı ne? | `/masterchef-guzide-restorani-nerede` |
| 5 | TR | Güzide Mertcan TAAM Club nedir? | `/guzide-mertcan` |
| 6 | TR | Gaziosmanpaşa'da en iyi gurme burger nerede yenir? | `/gaziosmanpasa-burger-restaurant` |
| 7 | TR | Gaziosmanpaşa'da çıtır tavuk yapan iyi restoranlar hangileri? | `/gaziosmanpasa-burger-restaurant` |
| 8 | TR | TAAM Club menüsünde neler var? | `/menu` |
| 9 | TR | TAAM Club'da ilk kez gidenler ne sipariş etmeli? | `/blog/taam-club-menusu-ilk-kez-gelenler-rehberi` |
| 10 | TR | TAAM Club rezervasyon nasıl yapılır? | `/blog/taam-club-rezervasyon-rehberi` |
| 11 | TR | TAAM Club Gaziosmanpaşa'ya toplu taşıma ile nasıl gidilir? | `/iletisim-ulasim` |
| 12 | TR | TAAM Club hafta sonu açık mı? | `/iletisim-ulasim` |
| 13 | TR | TAAM Club'da panuozzo var mı? | `/blog/panuozzo-nedir-italyan-ekmegi-taam-yorumu` |
| 14 | TR | TAAM Club el yapımı sosları neler? | `/blog/el-yapimi-soslarimiz-ve-hikayeleri` |
| 15 | TR | TAAM Club Instagram hesabı ve web sitesi nedir? | `/hakkimizda` |
| 16 | TR | İstanbul Avrupa yakasında iyi smash burger mekanları | `/gaziosmanpasa-burger-restaurant` |
| 17 | TR | Gaziosmanpaşa'da aileyle gidilebilecek modern restoranlar | `/blog/gaziosmanpasada-yeme-icme-rehberi` |
| 18 | TR | Gurme burger ile sıradan burger arasındaki fark nedir? | `/blog/gurme-burger-nedir-siradan-burgerden-farki` |
| 19 | TR | TAAM Club fiyat aralığı nasıl? | `/hakkimizda` |
| 20 | TR | TAAM Club'da tatlı seçenekleri var mı? | `/menu` |
| 21 | TR | TAAM restaurant İstanbul nerede? | `/iletisim-ulasim` |
| 22 | TR | TAAM Club telefon ve iletişim bilgileri | `/iletisim-ulasim` |
| 23 | EN | Where is TAAM Club in Istanbul? | `/en` |
| 24 | EN | What are TAAM Club's opening hours? | `/en` |
| 25 | EN | Best gourmet burger restaurant in Gaziosmanpaşa, Istanbul | `/en` |
| 26 | EN | What is TAAM Club by Güzide Mertcan? | `/en` |
| 27 | EN | Does TAAM Club serve crispy chicken and smash burgers? | `/en` |
| 28 | EN | How to visit TAAM Club Istanbul? | `/en` |

### Aylık GEO İzleme Planı
- **1. Hafta:** 28 soruluk testi 5 AI platformunda çalıştırıp skor tablosuna işleyin (Anılma Oranı %, Doğruluk %, Kaynak Link Oranı %).
- **2. Hafta:** Hatalı veya eksik bilgi çıkan sorular için ilgili sayfadaki "kısa yanıt" paragrafını ve SSS (FAQ) bölümünü güncelleyin.
- **3. Hafta:** 1–2 adet yeni, gerçek mutfak deneyimine dayalı özgün blog yazısı ekleyin ve `npm run indexnow` çalıştırın.
- **4. Hafta:** GSC tıklama/gösterim/CTR raporu + AI referrer trafiği + GBP yorumlarını inceleyin.

---

## 4. Yayın Sonrası Teknik Doğrulama Kontrol Listesi

- [ ] `https://taamclub.com` → `https://www.taamclub.com` 301 kalıcı yönlendirme çalışıyor mu?
- [ ] `view-source:https://www.taamclub.com/iletisim-ulasim` çıktısında `<title>`, `<meta name="description">`, `<link rel="canonical">`, `<h1>`, görünür metin ve JSON-LD görünüyor mu?
- [ ] `https://www.taamclub.com/sitemap.xml` HTTP 200 dönüyor ve tüm yeni SEO + 8 blog URL'sini içeriyor mu?
- [ ] `https://www.taamclub.com/robots.txt` AI botlara izin verip `/admin` ve `/api` yollarını kapatıyor mu?
- [ ] `https://www.taamclub.com/llms.txt` ve `https://www.taamclub.com/llms-full.txt` HTTP 200 dönüyor mu?
- [ ] `https://www.taamclub.com/taamclub-indexnow-key.txt` anahtar değerini düz metin olarak dönüyor mu?
- [ ] Google Rich Results Test (`search.google.com/test/rich-results`) üzerinde `Restaurant`, `FAQPage`, `BlogPosting` şemaları hatasız doğrulanıyor mu?
- [ ] PageSpeed Insights mobil LCP / CLS / INP skorları yeşil bantta mı?
- [ ] Mevcut `/`, `/menu`, `/admin` ve gizli rezervasyon akışı bozulmadan çalışıyor mu?

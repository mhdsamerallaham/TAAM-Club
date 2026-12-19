# CANLIYA GEÇİŞ VE DAĞITIM KONTROL LİSTESİ (PRODUCTION DEPLOYMENT CHECKLIST)

**Son Güncelleme:** 2026-11-02  
**Proje:** TAAM Club (`taam-club`)  
**Hedef Ortam:** Vercel (Production) + Supabase (Production)

---

## 1. Dağıtım Öncesi Teknik Kontroller (Pre-Deployment Technical Checks)

- [x] **TypeScript Derleme Kontrolü (`tsc -b`):** Sıfır hata ile tamamlandı (`tsconfig.app.json` içindeki `ignoreDeprecations` / `baseUrl` uyumsuzluğu giderildi).
- [x] **Statik Kod Analizi (`npm run lint`):** `oxlint` 22 dosyada **0 uyarı, 0 hata** ile geçti.
- [x] **Üretim Derlemesi (`npm run build`):** Vite 8 üretim paketi başarıyla oluşturuldu; `React.lazy()` kod bölme ile ana paket boyutu 500 kB sınırının altına (`468.25 kB`) indirildi.
- [x] **Vektörel Marka Logosu:** Orijinal Adobe Illustrator vektör koordinatları `src/components/ui/Logo.tsx`, `public/taam-logo.svg` ve `public/favicon.svg` dosyalarına işlendi.
- [x] **HTTP Güvenlik Başlıkları (`vercel.json`):** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` ve `Strict-Transport-Security` yapılandırıldı.
- [x] **SEO & GEO Dosyaları:** `public/robots.txt`, `public/sitemap.xml` ve `public/llms.txt` tüm rotaları (`/`, `/menu`, `/about`, `/careers`, `/contact`) kapsayacak şekilde güncellendi.

---

## 2. Supabase Veritabanı ve Güvenlik Kurulumu (Zorunlu Adımlar)

- [ ] **1. Canlı Supabase Projesi Oluşturma:** Supabase Dashboard üzerinde üretim projesi (`eu-central-1` Frankfurt gibi yakın bir bölge) oluşturuldu.
- [ ] **2. Veritabanı Şemasını Çalıştırma:** `supabase/migrations/001_init.sql` dosyası Supabase SQL Editor'de çalıştırıldı (`categories`, `products`, `instagram_posts`, `site_settings` tabloları oluştu).
- [ ] **3. Açık Kullanıcı Kaydını (Public Signup) Kapatma (`[CRITICAL/HIGH]`):**
  - Supabase Dashboard → **Authentication → Providers → Email** bölümünden **"Allow new users to sign up"** seçeneği **KAPATILDI (Disabled)**.
- [ ] **4. Yönetici Kullanıcısı Oluşturma:**
  - Supabase Dashboard → **Authentication → Users** üzerinden `info@taamclub.com` (veya yetkili yönetici e-postası) için güçlü bir parola ile kullanıcı oluşturuldu.
- [ ] **5. RLS Admin Rol Politikalarını Uygulama (`[HIGH-01]`):**
  - `docs/DATA_SECURITY_POLICY.md` Bölüm 2'de yer alan `public.is_admin()` fonksiyonu ve sıkılaştırılmış RLS politikaları Supabase SQL Editor'de çalıştırıldı.
- [ ] **6. Otomatik Yedekleme:** Supabase üzerinde günlük veritabanı yedeklemesi aktif edildi.

---

## 3. Vercel Ortam Değişkenleri ve Alan Adı Kurulumu

- [ ] **1. Ortam Değişkenlerini Tanımlama:**
  Vercel Dashboard → **Project Settings → Environment Variables** altında (Production, Preview, Development):
  - `VITE_SUPABASE_URL` = `https://<project-ref>.supabase.co`
  - `VITE_SUPABASE_ANON_KEY` = `<anon-public-jwt-key>`
  *(Uyarı: `service_role` gizli anahtarı kesinlikle buraya eklenmemelidir!)*
- [ ] **2. Özel Alan Adı (Custom Domain) Bağlama:**
  - `taamclub.com` ve `www.taamclub.com` DNS kayıtları Vercel'e yönlendirildi.
  - SSL/TLS sertifikasının otomatik olarak üretildiği doğrulandı.
- [ ] **3. Demo Modunun Kapandığını Doğrulama:**
  - Canlı ortamda `https://taamclub.com/admin` adresine gidildiğinde *"Demo Modu Aktif"* kutusunun **görünmediği**, yalnızca gerçek Supabase e-posta/şifre girişinin çalıştığı teyit edildi.

---

## 4. Hukuki, İçerik ve SEO Canlıya Geçiş Sonrası Kontroller

- [ ] **1. KVKK Bilgilerinin Tamamlanması:** `docs/BUSINESS_INPUT_REQUIRED.md` listesindeki şirket unvanı, MERSİS no ve açık adres bilgileri `docs/KVKK_AYDINLATMA_METNI.md` içinde dolduruldu ve sitede yayınlandı.
- [ ] **2. Gerçek Ürün Fotoğrafları:** `src/data/demo.ts` ve Supabase `products` tablosundaki Unsplash yer tutucu görselleri TAAM Club'ın kendi telifli ürün fotoğraflarıyla değiştirildi.
- [ ] **3. Yazı Tiplerinin Yerelleştirilmesi (Self-Hosting):** `Anton`, `Inter` ve `Manrope` yazı tipleri `public/fonts/` altına `.woff2` olarak taşındı.
- [ ] **4. Google Search Console & Bing Webmaster Tools:**
  - `https://taamclub.com` mülkü doğrulandı.
  - `https://taamclub.com/sitemap.xml` site haritası gönderildi.

---

## 5. Güvenlik Sertleştirmesi #2 & Supabase Auth Dashboard Kontrol Listesi

### 5.1 Supabase Auth Dashboard Ayarları (Manuel Doğrulama)
- [ ] **Public Signup Kapalı:** Supabase Dashboard → **Authentication → Providers → Email** → *"Allow new users to sign up"* **KAPALI (Disabled)**.
- [ ] **Email Confirmation Açık:** Aynı ekranda *"Confirm email"* **AÇIK (Enabled)**.
- [ ] **Admin Hesabı için MFA (2FA):** Supabase Dashboard → **Authentication → Multi-Factor Authentication (MFA)** → **TOTP (App Authenticator)** **AÇIK**; tüm admin hesaplarında 2FA kuruldu.
- [ ] **Auth CAPTCHA (Bot Koruması):** Supabase Dashboard → **Authentication → Attack Protection** → **CAPTCHA Protection** (Cloudflare Turnstile veya hCaptcha) **AÇIK**; rezervasyon API'si için Vercel ortam değişkenine `TURNSTILE_SECRET_KEY` tanımlandı.
- [ ] **Kısa JWT Ömrü:** Supabase Dashboard → **Project Settings → JWT Settings** (veya Authentication → Sessions) → *JWT expiry limit* kısa tutuldu (önerilen: **900–3600 saniye**, varsayılan 3600s aşılmamalı).

### 5.2 Admin `app_metadata.role` Geçişi & `012_security_hardening_2.sql` (SIRALI!)
`012_security_hardening_2.sql` e-posta tabanlı admin fallback'ini (`info@taamclub.com`) kaldırır. Bu nedenle migration'ı çalıştırmadan **ÖNCE** aşağıdaki SQL ile mevcut admin kullanıcısına `app_metadata.role = 'admin'` atanmalıdır:

```sql
-- ADIM 1 (ÖNCE BUNU ÇALIŞTIRIN): Mevcut admin kullanıcısına app_metadata rolü ata
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE lower(email) = 'info@taamclub.com';

-- Doğrulama:
SELECT id, email, raw_app_meta_data->>'role' AS app_role
FROM auth.users
WHERE lower(email) = 'info@taamclub.com';
```

- [ ] **ADIM 1 tamamlandı:** `app_role = 'admin'` doğrulandı; admin panelinde oturumu kapatıp yeniden giriş yapılarak yeni JWT alındı.
- [ ] **ADIM 2 tamamlandı:** `supabase/migrations/012_security_hardening_2.sql` Supabase SQL Editor'de çalıştırıldı.
- [ ] **ADIM 3 tamamlandı:** `scripts/verify-sql-security.sql` Supabase SQL Editor'de çalıştırıldı:
  - Sorgu 1 (anon'a açık yetkisiz `SECURITY DEFINER`): **0 satır**
  - Sorgu 2 (`staff_*`/`gbp_*` yetki sızıntısı): **0 satır**
  - Sorgu 3 (`is_taam_admin`): `has_email_fallback = false`, `checks_app_metadata = true`.

### 5.3 CSP `script-src` Sertleştirmesi
- `index.html` içindeki tek satır içi `<script>` (QR manifest yükleyici) `public/qr-manifest-init.js` dosyasına taşındı.
- `vercel.json` içindeki `Content-Security-Policy` başlığında `script-src 'self' 'unsafe-inline'` → **`script-src 'self'`** olarak sıkılaştırıldı (`<script type="application/ld+json">` yürütülebilir JS olmadığı için `script-src 'self'` ile tam uyumludur).
- Not: `style-src` içinde Tailwind/Framer Motion inline stilleri için `'unsafe-inline'` şimdilik korunmaktadır.



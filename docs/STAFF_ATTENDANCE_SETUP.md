# TAAM Club — QR Tabanlı Personel Giriş-Çıkış (Mesai Takip) Modülü Kurulum & Operasyon Rehberi

Bu doküman, `feature/staff-attendance` branch'inde geliştirilen QR tabanlı Personel Giriş-Çıkış modülünün güvenli kurulum, ortam değişkenleri, veritabanı migration, kiosk ilk kurulumu, SMTP testi, Preview doğrulaması ve geri alma (rollback) adımlarını içerir.

---

## 1. Kurulum Sırası (Önerilen)

1. **Veritabanı Yedeği Alın:** Supabase Dashboard → *Database → Backups* üzerinden güncel yedek alındığını doğrulayın.
2. **Önce Staging / Preview Ortamında Test Edin:**
   - `supabase/migrations/007_staff_attendance.sql` dosyasını inceleyin ve Supabase SQL Editor üzerinden çalıştırın.
   - Bu migration **yalnızca eklemelidir (additive)**; mevcut `categories`, `products`, `reservations` vb. hiçbir tabloya dokunmaz.
3. **Ortam Değişkenlerini Tanımlayın** (Vercel Preview ve Production için **ayrı** değerler girin).
4. **SMTP Bağlantısını Test Edin:** `npm run test:mail -- kendi@epostaniz.com`.
5. **Kiosk İlk Kurulumunu Yapın** (aşağıda Bölüm 3).
6. **Preview Deploy Doğrulamasını Tamamlayın** (aşağıda Bölüm 5).
7. Onay sonrası `feature/staff-attendance` branch'ini `main`'e merge edin.

---

## 2. Ortam Değişkenleri (Preview ve Production İçin Ayrı Değerler Önerilir)

Tüm şablonlar `.env.example` dosyasında yer alır. **Hiçbir gizli anahtarı veya şifreyi koda / git commit'lerine yazmayın.**

| Değişken | Konum | Açıklama |
|---|---|---|
| `SUPABASE_URL` | Sunucu (Vercel Env) | Supabase proje URL'si |
| `SUPABASE_SERVICE_ROLE_KEY` | Sunucu (Vercel Env) | **ASLA `VITE_` yapmayın!** Yalnızca sunucudaki Vercel Functions kullanır. |
| `STAFF_SESSION_SECRET` | Sunucu (Vercel Env) | En az 32 byte rastgele hex (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `STAFF_KIOSK_PASSWORD_HASH` | Sunucu (Vercel Env) | `npm run staff:hash-kiosk -- "<GucluSifre>"` çıktısı (`scrypt:...`) |
| `VITE_STAFF_PORTAL_PATH` & `STAFF_PORTAL_PATH` | İstemci + Sunucu | Personel portalı gizli yolu (örn. `/p-8k4m9x2q`). *Not: `VITE_*` istemci paketine gömülür; gerçek koruma kimlik doğrulama ve middleware bot engelidir.* |
| `VITE_KIOSK_PATH` & `KIOSK_PATH` | İstemci + Sunucu | İşletme kiosk gizli yolu (örn. `/k-7n3v5w9r`). |
| `SMTP_HOST` | Sunucu (Vercel Env) | SMTP sunucu adresi (örn. `mail.taamclub.com` veya sağlayıcı host) |
| `SMTP_PORT` | Sunucu (Vercel Env) | **Yalnızca `465` (SSL) veya `587` (STARTTLS)**. Port 25 güvenlik gereği reddedilir. |
| `SMTP_USER` | Sunucu (Vercel Env) | SMTP kullanıcı adı (örn. `info@taamclub.com`) |
| `SMTP_PASS` | Sunucu (Vercel Env) | SMTP şifresi (Preview ve Production'da ayrı tanımlayın) |
| `SMTP_FROM` | Sunucu (Vercel Env) | Gönderen başlığı (örn. `"TAAM Club Personel <info@taamclub.com>"`) |
| `ATTENDANCE_RETENTION_MODE` | Sunucu (Vercel Env) | `anonymize` (varsayılan) veya `delete`. *(Aşağıdaki KVKK notunu okuyun.)* |
| `CRON_SECRET` | Sunucu (Vercel Env) | Vercel Cron `Authorization: Bearer <CRON_SECRET>` doğrulama anahtarı |

---

## 3. Kiosk İlk Kurulumu

1. Yerel terminalde güçlü bir kiosk şifresi için scrypt hash üretin:
   ```bash
   npm run staff:hash-kiosk -- "CokGucluKioskSifresi2026!"
   ```
2. Çıkan `STAFF_KIOSK_PASSWORD_HASH=scrypt:...` değerini Vercel Environment Variables içine ekleyin ve yeniden deploy edin.
3. İşletmedeki kiosk bilgisayarında gizli kiosk URL'sini (`https://www.taamclub.com/<KIOSK_PATH>`) açın, cihaz adını (örn. `"Kasa Tableti"`) ve belirlediğiniz kiosk şifresini girin.
4. Oturum uzun ömürlü (`HttpOnly`, `Secure`) cookie olarak saklanır; gerekirse `/admin` → **Personel İşlemleri → Ayarlar, KVKK & Kiosk** sekmesinden tek tıkla sonlandırabilirsiniz.

---

## 4. SMTP Kurulumu ve `test:mail`

`.env.local` dosyasına `SMTP_HOST`, `SMTP_PORT` (`465` veya `587`), `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` girdikten sonra çalıştırın:
```bash
npm run test:mail -- test@epostaniz.com
```
- Script önce `transporter.verify()` ile TLS/SSL ve kimlik doğrulamayı test eder; hata varsa (AUTH 535, port, TLS/SSL uyuşmazlığı) nedenini açıkça yazar.
- Başarılıysa belirtilen adrese test e-postası gönderir.
- **Not:** SMTP henüz ayarlı değilse veya geçici arıza yaşanırsa, personel "Şifremi unuttum" ekranında genel hata + *"Yöneticinizden şifre sıfırlama talep edin"* mesajını görür; sistemin geri kalanı etkilenmez.

---

## 5. Preview Deploy Doğrulama Adımları

`feature/staff-attendance` branch'i Vercel Preview'da yayına alındığında:
1. **Mevcut Site Regresyonu:** `/`, `/menu`, `/about`, `/contact`, `/kurucu-hakkinda`, `/guzide-mertcan-kimdir`, `/iletisim-ulasim`, `/blog`, `/admin` sayfalarının tümünün HTTP 200 ile hatasız açıldığını ve `view-source` çıktısında 25 prerender sayfanın korunduğunu doğrulayın.
2. **Gizlilik & Bot Engeli:**
   - `curl -I -A "GPTBot" https://<preview>/<STAFF_PORTAL_PATH>` → **HTTP 403** dönmeli.
   - `curl -I https://<preview>/<STAFF_PORTAL_PATH>` → `X-Robots-Tag: noindex, ...`, `Cache-Control: no-store`, `Permissions-Policy: camera=(self)...` dönmeli.
   - `https://<preview>/sitemap.xml` ve `https://<preview>/robots.txt` içinde gizli path'ler **yer almamalı**.
3. **Uçtan Uca Mesai Testi:**
   - Personel kaydı → `pending` ekranı → Admin panelinde **Onayla** (otomatik `P-0001` atanır) → Kiosk'ta **GİRİŞ** QR → Personel telefonunda okut → Kiosk 5 sn *"Hoş geldiniz, \<Ad Soyad\>"* gösterir → Admin panelinden **Excel (.xlsx) İndir** ile 3 sayfayı kontrol edin.

---

## 6. KVKK, Yedek Silme Politikası ve Hukuki Hatırlatmalar

- **`ATTENDANCE_RETENTION_MODE=anonymize` (Varsayılan):** Personel hesabını sildiğinde ad-soyad, telefon, e-posta, şifre hash'i, `personel_no`, oturumlar, OTP'ler ve onay kayıtlarındaki IP/user-agent **tek transaction'da kalıcı silinir**. Mesai kayıtlarında `employee_id = NULL` yapılır (`personel_no` ve `position` mesai tablosunda hiç tutulmadığı için anonim kayıtlar hiçbir kişiye bağlanamaz). **ÖNEMLİ:** İş Kanunu ve SGK mevzuatı gereği puantaj kayıtlarının yasal saklama yükümlülüğü olabilir; `anonymize` vs `delete` seçimi ve taslak KVKK/Sözleşme metinleri için mutlaka **hukuki/mali müşavir görüşü** alın.
- **Yedeklerde Kalan Verinin Silme Politikası:** Supabase otomatik günlük yedekleri planınıza göre (Free: 0 gün / Pro: 7–30 gün) döngüsel olarak tutulur ve saklama süresi dolduğunda otomatik üzerine yazılarak silinir. Hesap silme talebi canlı veritabanında anında uygulanır; yedekten geri dönülmesi gereken olağanüstü bir durumda `staff_audit_logs` içindeki silme kayıtları esas alınarak silme işlemi tekrar uygulanmalıdır.
- **Mevcut Admin Paneli Güvenlik Notu:** [AdminPage.tsx](file:///c:/Users/ASUS/.gemini/antigravity-ide/scratch/taam-club/src/pages/AdminPage.tsx) içinde test amaçlı bırakılmış yerel `samer` fallback hesabı Supabase JWT üretmediği için yeni `/api/staff/admin/*` uç noktalarında **kabul edilmez**. Canlıya geçmeden önce mevcut admin panelindeki geçici `samer` yerel hash fallback'inin kaldırılması şiddetle önerilir.

---

## 7. Vercel Plan Limitleri & Geri Alma (Rollback) Planı

- **Vercel Limitleri:**
  - Toplam **6 Serverless Function** eklendi (Vercel Hobby limiti: 12 — %100 uyumlu).
  - Günlük 1 cron (`/api/staff/cron/cleanup`, `0 3 * * *`) Vercel Hobby ve Pro planlarında desteklenir.
  - Excel üretimi sıfır dış bağımlılıklı `xlsxBuilder.ts` ile yapıldığından ~5ms sürer ve Vercel 10s/30s limitlerine hiç takılmaz.
- **Geri Alma (Rollback):**
  1. Kodu geri almak için Vercel'de önceki `main` deployment'a dönün veya `feature/staff-attendance` branch'ini revert edin.
  2. Veritabanını geri almak için önce yedek alıp [007_staff_attendance_rollback.sql](file:///c:/Users/ASUS/.gemini/antigravity-ide/scratch/taam-club/supabase/migrations/007_staff_attendance_rollback.sql) dosyasını çalıştırın (yalnızca `staff_` önekli tabloları kaldırır, mevcut site tablolarına dokunmaz).

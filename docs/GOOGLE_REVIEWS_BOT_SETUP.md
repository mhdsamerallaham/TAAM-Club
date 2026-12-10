# TAAM Club — Google Yorumlar Otomatik Cevap Botu Kurulum & İşletim Rehberi

Bu rehber, **Admin Paneli → Google Yorumlar** modülünün kurulumunu, Google Business Profile API başvurusunu, OAuth yapılandırmasını, canlıya alma (DRY-RUN → Canlı) ve geri alma (rollback) adımlarını içerir.

---

## 1. Google Cloud & Business Profile API Başvurusu

1. **Google Cloud Console:** [console.cloud.google.com](https://console.cloud.google.com) üzerinde projenizi seçin.
2. **Business Profile API Erişim Başvurusu (Zorunlu):**
   - Google, Business Profile API'lerini varsayılan olarak kotalı/kısıtlı tutar.
   - [Google Business Profile API Prerequisites](https://developers.google.com/my-business/content/prereqs) sayfasındaki erişim başvuru formunu doldurun (Google Cloud Project Number + doğrulanmış işletme profiliniz gerekir).
   - Başvuru onaylandıktan sonra şu API'leri etkinleştirin:
     - `My Business Account Management API`
     - `My Business Business Information API`
     - `Google My Business API` (v4 Reviews endpoint için)
   - *Not:* Onay gelene kadar bot **Mock (Sahte Test) Modu** ile tüm akışı (DRY-RUN, günlük 10 limit, taslaklar, geçmiş) test etmenize izin verir.

## 2. OAuth Onay Ekranı & Refresh Token Süresinin Dolmaması

1. **Google Auth Platform → Audience / OAuth Consent Screen:**
   - **ÖNEMLİ:** Uygulama **Testing** durumunda kalırsa Google, OAuth refresh token'ları **7 günde bir** otomatik iptal eder!
   - Kesintisiz çalışma için uygulamayı **Publish App (Production)** durumuna alın.
   - Kapsam (Scope): Yalnızca `https://www.googleapis.com/auth/business.manage` ve `email`.
2. **OAuth Client (Web Application) Redirect URI:**
   - **Production:** `https://www.taamclub.com/api/gbp/oauth?action=callback`
   - **Preview / Lokal (isteğe bağlı):** `https://<preview-domain>/api/gbp/oauth?action=callback`

## 3. Ortam Değişkenleri (Vercel Environment Variables)

> **Güvenlik:** Aşağıdaki anahtarların **HİÇBİRİ** `VITE_` önekiyle tanımlanmamalıdır ve asla git'e commit edilmemelidir. **Preview** ve **Production** ortamları için ayrı değerler kullanın.

| Değişken | Açıklama |
| --- | --- |
| `GOOGLE_OAUTH_CLIENT_ID` | Google Cloud OAuth Web Client ID |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Google Cloud OAuth Client Secret |
| `GOOGLE_OAUTH_REDIRECT_URI` | `https://www.taamclub.com/api/gbp/oauth?action=callback` |
| `GBP_ENCRYPTION_KEY` | 64 karakter rastgele hex (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `REPLY_PROVIDER` | `gemini` (ücretsiz katman önerilir) veya `claude` |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) adresinden alınan anahtar |
| `ANTHROPIC_API_KEY` | Opsiyonel (`REPLY_PROVIDER=claude` ise) |
| `GBP_ACCOUNT_ID` / `GBP_LOCATION_ID` | Opsiyonel; Admin panelinden de seçilebilir |
| `CRON_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Mevcut değişkenler yeniden kullanılır |

## 4. Veritabanı Migration (Canlıya Uygulama)

1. **Önce yedek alın** (Supabase Dashboard → Database → Backups) ve mümkünse Preview/Staging ortamında deneyin.
2. Supabase Dashboard → **SQL Editor** ekranında `supabase/migrations/009_gbp_reviews_bot.sql` dosyasını çalıştırın.
3. Yalnızca `gbp_*` önekli 6 yeni tablo ve 3 `service_role` RPC fonksiyonu eklenir; mevcut tablolara dokunulmaz.

## 5. Account ID & Location ID Bulma

- **Yöntem 1 (Admin Paneli — Önerilen):** `Admin → Google Yorumlar → Google Bağlantı & Loglar → Google ile Bağla` → ardından **İşletme Konumlarını Listele** butonuna tıklayıp TAAM Club şubesini seçin.
- **Yöntem 2 (CLI Script):**
  ```bash
  node --env-file=.env.local scripts/list-gbp-locations.mjs
  ```

## 6. İlk Çalıştırma (DRY-RUN → Canlı Geçiş)

1. Sistem güvenlik gereği **`dry_run = true`** (ve API onayı öncesi `use_mock = true`) başlar.
2. Admin Paneli → **Google Yorumlar** → **Şimdi Çalıştır** butonuna basın.
3. **Taslaklar & İnceleme** ve **Geçmiş** sekmelerinden üretilen cevapların tonunu, dilini ve WhatsApp (`0539 389 15 37`) yönlendirmesini kontrol edin.
4. Google OAuth bağlanıp konum seçildiğinde **Bot & Marka Ayarları** sekmesinden:
   - `Mock Adaptör` işaretini kaldırın,
   - `DRY-RUN (Test Modu)` işaretini kaldırın,
   - Kaydedin. Artık günlük Cron (`11:00` Istanbul) günde en fazla **10** cevapsız yoruma otomatik cevap gönderir.
5. Acil durumda üstteki **Duraklat (Kill Switch)** butonu botu anında durdurur.

## 7. Rollback (Geri Alma) Planı

1. Admin panelinden **Duraklat** butonuna basın veya Vercel'de önceki dağıtıma dönün.
2. Veritabanı tablolarını kaldırmak isterseniz `supabase/migrations/009_gbp_reviews_bot_rollback.sql` dosyasını çalıştırın (yalnızca `gbp_*` nesnelerini siler).

## 8. Bilinen Sınırlamalar

- **Vercel Hobby Cron Limiti:** Hobby planda en fazla 2 cron ve günde 1 çalışma desteklenir (`api/staff/cron/cleanup` + `api/gbp/cron/run` = 2/2).
- **Google Business Profile API Onayı:** Google'ın API erişim başvurusu onaylanana kadar gerçek Google yorumları yerine Mock adaptör kullanılır.
- **Google Moderasyon Gecikmesi:** Google'ın cevap moderasyon durumu (yayınlandı/reddedildi) anlık değil, sonraki bot çalışmasında `reviews.list` üzerinden senkronize edilir.

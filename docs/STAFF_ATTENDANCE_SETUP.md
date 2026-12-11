# TAAM Club — Personel Giriş-Çıkış, Sabit Giriş Saatleri & İzinli Gün Kurulum Rehberi

Bu rehber, vardiya/şift düzenleyicisi kaldırılıp **Sabit Giriş Saatleri (10:00 / 12:00 / 14:00) + 16:00 İzinli Gün** modeline geçirilen Personel Modülünün kurulumunu, hesap kurallarını ve bakım adımlarını açıklar.

---

## 1. Hesaplama Kuralları (Özet)

- **Vardiya/Kişisel Saat Yok:** Hiçbir personele vardiya, giriş veya çıkış saati atanmaz. Aynı personel her gün farklı sabit giriş saatiyle gelebilir.
- **Sabit Giriş Saatleri (`10:00`, `12:00`, `14:00`, Europe/Istanbul):**
  - `09:00` öncesi → `10:00` girişi, zamanında (`early_before_first_slot_to_first = true`).
  - `09:00–10:00` → `10:00` girişi, zamanında (sayım `10:00`'dan başlar).
  - `10:00–11:00` → `10:00` girişi, geç (dakika = `floor((t - S) / 60 sn)`).
  - `11:00–12:00` → `12:00` girişi, zamanında (sayım `12:00`'dan başlar).
  - `12:00–13:00` → `12:00` girişi, geç.
  - `13:00–14:00` → `14:00` girişi, zamanında (sayım `14:00`'dan başlar).
  - `14:00–16:00` → `14:00` girişi, geç.
- **Net Süre & Günlük Ekstra Mesai:**
  - Erken gelenin sabit giriş saatinden (S) önceki süresi **hesaplanmaz**.
  - `late_start_mode = 'actual'` (varsayılan): geç gelenin sayımı gerçek giriş saatinden başlar. (`'slot'` modunda S'den başlar.)
  - Günlük standart süre **8 saat**; 8 saatin üstü **Ekstra Mesai**, altı bilgi amaçlı **Eksik Süre**dir.
  - Haftalık hedef (**45 saat**) yalnızca bilgilendirme/ilerleme çubuğu içindir.
- **İzinli Gün Kuralı (`16:00` Kesim):**
  - Aktif istihdam dönemindeki (`staff_employment_periods`) personel saat **16:00**'ya kadar hiç giriş yapmadıysa o gün **İzinli** sayılır ve `staff_leave_days` tablosuna kalıcı kaydedilir.
  - Kesimden sonra giriş gelirse (`after_cutoff_checkin_mode = 'accept_flagged'`), QR kaydı kabul edilir, gün `"Kesim Sonrası Giriş"` işaretlenir ve mevcut izinli kaydı silinmeden `status='revoked'` (`qr_giriş_geldi`) yapılır.
  - İşletme kapalı günlerinde (`closed_weekdays`) ve onay öncesi / pasif dönemlerde izinli yazılmaz.
- **Sürümlü Ayarlar (`effective_from`):** Ayar değişiklikleri seçilen tarihten itibaren geçerlidir; geçmiş ayların hesabını değiştirmez.

## 2. Veritabanı Migration Uygulama Sırası

1. **Önce yedek alın** (Supabase Dashboard → Database → Backups) ve mümkünse Preview ortamında test edin.
2. Supabase Dashboard → **SQL Editor** ekranında `supabase/migrations/010_staff_fixed_slots_and_leaves.sql` dosyasını çalıştırın.
3. Bu migration yalnızca eklemelidir (`staff_slot_configs`, `staff_employment_periods`, `staff_leave_days` + KVKK silme güncellemesi). Ham `staff_attendance_logs` kayıtlarına dokunulmaz; `staff_shifts` ve `shift_id` deprecated olarak korunur.

## 3. İzinli Gün Cron'u & Vercel Plan Hassasiyeti

- `api/staff/cron/leave-days.ts` (`CRON_SECRET` korumalı) son **35 gün** için idempotent ve kendini onaran izinli gün kaydı oluşturur.
- **Vercel Hobby Plan Notu:** Hobby planda en fazla **2 cron** izni olduğundan ve mevcut 2 cron (`/api/staff/cron/cleanup` + `/api/gbp/cron/run`) dolu olduğundan 3. cron `vercel.json`'a eklenmemiştir. Bunun yerine:
  1. `reconcileStaffLeaveDays()` mevcut gece cron'u `api/staff/cron/cleanup.ts` içinde otomatik çalışır.
  2. Admin **"Bugün"** paneli 16:00 sonrası eksik izinli günleri canlı türetip anında gösterir.
  3. Vercel Pro'ya geçildiğinde `vercel.json`'a `{"path": "/api/staff/cron/leave-days", "schedule": "15 13 * * *"}` (16:15 Istanbul) doğrudan eklenebilir.

## 4. Rollback (Geri Alma) Planı

- Önceki koda dönmek için git/Vercel üzerinden bir önceki dağıtıma dönün.
- 010 tablolarını kaldırmak isterseniz `supabase/migrations/010_staff_fixed_slots_and_leaves_rollback.sql` dosyasını çalıştırın (mevcut ham giriş-çıkış ve personel verileri etkilenmez).

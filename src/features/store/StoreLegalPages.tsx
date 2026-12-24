import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { COMPANY_LEGAL_INFO, STORE_PUBLIC_ENABLED } from './config';
import StoreLegalFooter from './StoreLegalFooter';

function LegalPageShell({
  title,
  description,
  canonicalPath,
  badge,
  children,
}: {
  title: string;
  description: string;
  canonicalPath: string;
  badge: string;
  children: ReactNode;
}) {
  const { lang } = useLangStore();

  return (
    <div className="min-h-screen bg-taam-off-white pt-24 md:pt-32">
      <SEOHead
        title={`${title} | TAAM Club Gastro-Market`}
        description={description}
        canonicalPath={canonicalPath}
        noindex={!STORE_PUBLIC_ENABLED}
      />

      <div className="container-taam max-w-4xl pb-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={toLocalizedPath('/magaza', lang)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-taam-blue hover:text-taam-red transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Mağazaya Dön
          </Link>
          <Link
            to={toLocalizedPath('/sepet', lang)}
            className="text-sm font-semibold text-taam-blue/70 hover:text-taam-blue underline underline-offset-4"
          >
            Sepete Git
          </Link>
        </div>

        <article className="bg-white rounded-3xl border border-taam-blue/10 p-6 sm:p-10 shadow-xs space-y-6 text-taam-charcoal">
          <header className="border-b border-taam-blue/10 pb-5 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-taam-blue/5 text-taam-blue text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-taam-red" />
              {badge}
            </span>
            <h1 className="font-display font-800 text-2xl sm:text-3xl text-taam-blue">{title}</h1>
            <p className="text-xs text-taam-blue/60">
              {COMPANY_LEGAL_INFO.tradeName} • {COMPANY_LEGAL_INFO.website}
            </p>
          </header>

          <div className="space-y-5 text-sm leading-relaxed text-taam-charcoal/90">{children}</div>
        </article>
      </div>

      <StoreLegalFooter />
    </div>
  );
}

function SellerIdentityBox() {
  return (
    <div className="rounded-2xl bg-taam-off-white border border-taam-blue/10 p-4 sm:p-5 text-xs sm:text-sm space-y-1.5">
      <p><strong>Satıcı Unvanı:</strong> {COMPANY_LEGAL_INFO.tradeName}</p>
      <p><strong>Adres:</strong> {COMPANY_LEGAL_INFO.address}</p>
      <p><strong>Vergi Dairesi / VKN:</strong> {COMPANY_LEGAL_INFO.taxOffice} / {COMPANY_LEGAL_INFO.taxNumber}</p>
      <p><strong>MERSİS No:</strong> {COMPANY_LEGAL_INFO.mersis}</p>
      <p><strong>Ticaret Sicil No:</strong> {COMPANY_LEGAL_INFO.tradeRegistryNo} ({COMPANY_LEGAL_INFO.chamber})</p>
      <p><strong>Telefon:</strong> {COMPANY_LEGAL_INFO.phone}</p>
      <p><strong>E-posta:</strong> {COMPANY_LEGAL_INFO.email}</p>
      <p><strong>İnternet Sitesi:</strong> {COMPANY_LEGAL_INFO.website}</p>
    </div>
  );
}

export function DistanceSalesPage() {
  return (
    <LegalPageShell
      title="Mesafeli Satış Sözleşmesi"
      description="TAAM Market ve Turizm İşletmeleri A.Ş. (TAAM Club Gastro-Market) Mesafeli Satış Sözleşmesi."
      canonicalPath="/mesafeli-satis-sozlesmesi"
      badge="6502 Sayılı Kanun Kapsamında"
    >
      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">1. Taraflar</h2>
        <p>
          İşbu Mesafeli Satış Sözleşmesi (&ldquo;Sözleşme&rdquo;), aşağıda bilgileri yer alan Satıcı ile{' '}
          <strong>{COMPANY_LEGAL_INFO.website}</strong> internet sitesi üzerinden elektronik ortamda sipariş veren
          tüketici (&ldquo;Alıcı&rdquo;) arasında, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli
          Sözleşmeler Yönetmeliği hükümlerine uygun olarak akdedilmiştir.
        </p>
        <SellerIdentityBox />
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">2. Sözleşmenin Konusu</h2>
        <p>
          İşbu Sözleşme&apos;nin konusu, Alıcı&apos;nın Satıcı&apos;ya ait <strong>{COMPANY_LEGAL_INFO.website}/magaza</strong>{' '}
          internet sitesinden elektronik ortamda siparişini verdiği, nitelikleri ve satış fiyatı sipariş özetinde
          belirtilen gıda, gurme market, zeytinyağı, meze, baharat ve kişisel bakım ürünlerinin satışı ve teslimi ile
          ilgili olarak tarafların hak ve yükümlülüklerinin belirlenmesidir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">3. Ürün Bilgileri, Fiyat ve Ödeme</h2>
        <p>
          Ürünlerin cinsi, türü, miktarı, marka/modeli, KDV dahil satış bedeli ve kargo ücreti siparişin onaylandığı
          anda ödeme sayfasında ve Alıcı&apos;ya iletilen sipariş özetinde yer alır. Ödemeler banka/kredi kartı
          (Visa, Mastercard, Troy) aracılığıyla 3D Secure güvenlik protokolü üzerinden tahsil edilir.
        </p>
        <p>
          1.000 TL ve üzeri siparişlerde kargo ücretsizdir; 1.000 TL altındaki siparişlerde standart kargo ücreti
          sipariş özetinde açıkça gösterilir ve toplam tutara eklenir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">4. Teslimat Koşulları</h2>
        <p>
          Siparişler, ödemenin onaylanmasını takiben en geç 1–3 iş günü içerisinde anlaşmalı kargo firması (
          {COMPANY_LEGAL_INFO.cargoCarrier}) aracılığıyla Alıcı&apos;nın belirttiği teslimat adresine gönderilir. Her
          halükârda teslimat, yasal azami süre olan 30 (otuz) günü aşmaz.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">5. Cayma Hakkı ve İstisnaları</h2>
        <p>
          Alıcı, teslimat tarihinden itibaren <strong>14 (on dört) gün</strong> içinde herhangi bir gerekçe göstermeksizin
          ve cezai şart ödemeksizin sözleşmeden cayma hakkına sahiptir. Cayma bildirimi{' '}
          <strong>{COMPANY_LEGAL_INFO.email}</strong> adresine veya <strong>{COMPANY_LEGAL_INFO.phone}</strong> numaralı
          hatta iletilebilir.
        </p>
        <p>
          Mesafeli Sözleşmeler Yönetmeliği&apos;nin 15. maddesi uyarınca; çabuk bozulabilen veya son kullanma tarihi
          geçebilecek gıda ürünleri ile tesliminden sonra ambalaj, bant, mühür, paket gibi koruyucu unsurları açılmış
          olup iadesi sağlık ve hijyen açısından uygun olmayan ürünlerde (açılmış gıda kavanozları, zeytinyağı,
          baharat, kişisel bakım/sabun ürünleri) cayma hakkı kullanılamaz.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">6. İade ve Bedel İadesi</h2>
        <p>
          Cayma hakkı kapsamındaki veya kargoda hasar görmüş/ayıplı ürünlerin iadesi onaylandıktan sonra, ürün bedeli
          en geç <strong>14 (on dört) gün</strong> içinde Alıcı&apos;nın ödeme yaptığı kart/ödeme aracına tek seferde
          iade edilir. Banka işlem sürelerine bağlı olarak kart ekstresine yansıma süresi ilgili bankanın
          uygulamasına tabidir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">7. Uyuşmazlık Çözümü</h2>
        <p>
          İşbu Sözleşme&apos;den doğabilecek uyuşmazlıklarda Ticaret Bakanlığınca her yıl belirlenen parasal sınırlar
          dahilinde Alıcı&apos;nın yerleşim yerindeki veya tüketici işleminin yapıldığı yerdeki Tüketici Hakem
          Heyetleri ve Tüketici Mahkemeleri yetkilidir.
        </p>
      </section>
    </LegalPageShell>
  );
}

export function PreInfoFormPage() {
  return (
    <LegalPageShell
      title="Ön Bilgilendirme Formu"
      description="TAAM Club Gastro-Market siparişi öncesi 6502 sayılı kanun kapsamında Ön Bilgilendirme Formu."
      canonicalPath="/on-bilgilendirme-formu"
      badge="Sipariş Öncesi Bilgilendirme"
    >
      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">1. Satıcı Bilgileri</h2>
        <SellerIdentityBox />
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">2. Ürün ve Ödeme Bilgileri</h2>
        <p>
          Siparişe konu ürün/ürünlerin temel özellikleri, KDV dahil birim ve toplam fiyatları, kargo ücreti ve ödeme
          yöntemi siparişin onaylanmasından önce Sepet ve Ödeme ekranında Alıcı&apos;nın bilgisine sunulur.
        </p>
        <p>
          Tüm ödemeler Türk Lirası (TL) üzerinden, 256-Bit SSL sertifikası ve 3D Secure korumalı banka sanal POS
          altyapısı ile gerçekleştirilir. Kredi kartı bilgileriniz Satıcı sunucularında saklanmaz.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">3. Kargo ve Teslimat Süreci</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Kargo Firması: {COMPANY_LEGAL_INFO.cargoCarrier}</li>
          <li>Kargoya Verilme Süresi: Ödeme onayından itibaren 1–3 iş günü</li>
          <li>Ücretsiz Kargo Limiti: 1.000 TL ve üzeri siparişlerde ücretsiz kargo</li>
          <li>Teslimat Bölgesi: Türkiye geneli tüm il ve ilçeler</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">4. Cayma Hakkı ve İletişim</h2>
        <p>
          Alıcı, yasal istisnalar saklı kalmak kaydıyla teslimattan itibaren 14 gün içinde cayma hakkını kullanabilir.
          Her türlü soru, iptal veya iade talebiniz için <strong>{COMPANY_LEGAL_INFO.email}</strong> veya{' '}
          <strong>{COMPANY_LEGAL_INFO.phone}</strong> üzerinden bizimle iletişime geçebilirsiniz.
        </p>
      </section>
    </LegalPageShell>
  );
}

export function ReturnDeliveryPolicyPage() {
  return (
    <LegalPageShell
      title="İptal, İade ve Teslimat Koşulları"
      description="TAAM Club Gastro-Market sipariş iptali, ürün iadesi, hasarlı kargo ve Yurtiçi Kargo teslimat koşulları."
      canonicalPath="/iptal-ve-iade-kosullari"
      badge="Teslimat & İade Politikası"
    >
      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">1. Sipariş Hazırlama ve Teslimat</h2>
        <p>
          TAAM Club Gastro-Market üzerinden verilen siparişler, gıda güvenliği ve soğuk zincir/koruyucu ambalaj
          standartlarına uygun şekilde paketlenerek <strong>1–3 iş günü</strong> içerisinde{' '}
          <strong>{COMPANY_LEGAL_INFO.cargoCarrier}</strong> ile gönderilir. Kargoya verilen siparişlerin takip numarası
          müşteriye iletilir ve <Link to="/siparis-takip" className="text-taam-red font-semibold underline">Sipariş Takip</Link>{' '}
          sayfasından sorgulanabilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">2. Sipariş İptali</h2>
        <p>
          Henüz kargoya verilmemiş siparişlerinizi <strong>{COMPANY_LEGAL_INFO.phone}</strong> numaralı telefon veya{' '}
          <strong>{COMPANY_LEGAL_INFO.email}</strong> e-posta adresimiz üzerinden sipariş numaranızı paylaşarak ücretsiz
          olarak iptal edebilirsiniz. İptal edilen siparişlerin ödemesi aynı iş günü iade sürecine alınır.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">3. İade Koşulları ve 14 Gün Cayma Hakkı</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Ambalajı açılmamış, koruyucu bandı/mührü bozulmamış ve son kullanma tarihi geçmemiş ürünler teslimattan
            itibaren <strong>14 gün</strong> içinde iade edilebilir.
          </li>
          <li>
            6502 sayılı Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca; ambalajı açılmış gıda ürünleri, çabuk
            bozulabilen ürünler ve hijyen koruyucu bandı açılmış kişisel bakım/sabun ürünlerinde iade kabul edilmez.
          </li>
          <li>
            Kargoda kırılmış, akmış veya hasar görmüş ürünler için teslimat anında kargo görevlisine tutanak
            tutturmanız ve fotoğraf ile <strong>{COMPANY_LEGAL_INFO.email}</strong> adresine bildirmeniz halinde
            ücretsiz değişim veya tam bedel iadesi yapılır.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">4. Ücret İadesi Süresi</h2>
        <p>
          İade edilen ürün tarafımıza ulaşıp kontrol edildikten sonra en geç <strong>14 gün</strong> içinde ödeme
          yaptığınız kredi/banka kartına iade gerçekleştirilir. Kredi kartına iade edilen tutarın karta yansıma süresi
          bankanızın işlem süreçlerine bağlı olarak genellikle 2–7 iş günü sürer.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">5. İade Adresi ve İletişim</h2>
        <SellerIdentityBox />
      </section>
    </LegalPageShell>
  );
}

export function PrivacyKvkkPage() {
  return (
    <LegalPageShell
      title="Gizlilik, KVKK ve Çerez Politikası"
      description="TAAM Market ve Turizm İşletmeleri A.Ş. 6698 sayılı KVKK aydınlatma metni, çerez politikası ve ödeme güvenliği."
      canonicalPath="/gizlilik-ve-kvkk"
      badge="6698 Sayılı KVKK & Çerez Politikası"
    >
      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">1. Veri Sorumlusu</h2>
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu (&ldquo;KVKK&rdquo;) uyarınca kişisel verileriniz, veri
          sorumlusu sıfatıyla <strong>{COMPANY_LEGAL_INFO.tradeName}</strong> tarafından aşağıda açıklanan kapsamda
          işlenmektedir.
        </p>
        <SellerIdentityBox />
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">2. İşlenen Kişisel Veriler ve Amaçları</h2>
        <p>
          Sipariş ve teslimat süreçlerinin yürütülmesi amacıyla ad-soyad, telefon numarası, e-posta adresi, teslimat
          ve fatura adresi bilgileri; sözleşmenin kurulması ve ifası, kargo gönderimi, faturalandırma ve müşteri
          destek hizmetlerinin sağlanması amaçlarıyla sınırlı olarak işlenir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">3. Kredi Kartı ve Ödeme Güvenliği</h2>
        <p>
          <strong>{COMPANY_LEGAL_INFO.website}</strong> üzerindeki tüm veri iletimi <strong>256-Bit SSL</strong>{' '}
          şifreleme ile korunur. Kredi kartı veya banka kartı bilgileriniz (kart numarası, son kullanma tarihi, CVV)
          hiçbir şekilde TAAM Club sunucularında kaydedilmez ve saklanmaz; doğrudan bankanın 3D Secure güvenli ödeme
          altyapısına iletilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">4. Çerez Politikası (Cookie Policy)</h2>
        <p>
          Web sitemizde kullanıcı deneyimini iyileştirmek, dil tercihinizi ve alışveriş sepetinizi korumak amacıyla
          zorunlu teknik çerezler (<code>taam_cart_v1</code> gibi) ile anonim ziyaretçi istatistikleri için analiz
          çerezleri kullanılmaktadır.
        </p>
        <p>
          Çerezlerde hiçbir şekilde kredi kartı numarası, şifre veya hassas finansal bilgi saklanmaz. Tarayıcınızın
          ayarlarından çerezleri dilediğiniz zaman silebilir veya engelleyebilirsiniz; ancak zorunlu çerezlerin
          kapatılması sepet ve oturum özelliklerinin çalışmasını etkileyebilir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display font-700 text-lg text-taam-blue">5. Veri Aktarımı ve KVKK Haklarınız</h2>
        <p>
          Kişisel verileriniz yalnızca yasal yükümlülüklerin yerine getirilmesi, kargo teslimatı ({COMPANY_LEGAL_INFO.cargoCarrier})
          ve ödeme işlemlerinin tamamlanması amacıyla yetkili iş ortaklarıyla paylaşılır. KVKK&apos;nın 11. maddesi
          kapsamındaki tüm bilgi alma, düzeltme ve silme taleplerinizi <strong>{COMPANY_LEGAL_INFO.email}</strong>{' '}
          adresine iletebilirsiniz.
        </p>
      </section>
    </LegalPageShell>
  );
}

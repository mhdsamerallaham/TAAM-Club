import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarCheck, Clock, MapPin, Mail, UtensilsCrossed } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { BRAND_ENTITY, SITE_CANONICAL_ORIGIN } from '@/features/blog/posts';
import { RESERVATIONS_PUBLIC_ENABLED } from '@/features/reservation/config';
import { useReservationModalStore } from '@/features/reservation/store';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';

function ReservationCtaButton({ label = 'Rezervasyon Yap' }: { label?: string }) {
  const openModal = useReservationModalStore((s) => s.openModal);
  if (RESERVATIONS_PUBLIC_ENABLED) {
    return (
      <button
        type="button"
        onClick={openModal}
        className="btn-taam btn-taam-red text-sm px-6 py-3.5 inline-flex items-center gap-2"
      >
        <CalendarCheck size={16} />
        {label}
      </button>
    );
  }
  return (
    <Link
      to="/menu"
      className="btn-taam btn-taam-red text-sm px-6 py-3.5 inline-flex items-center gap-2"
    >
      <UtensilsCrossed size={16} />
      Menüyü İncele
    </Link>
  );
}

function FaqBlock({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="mt-10 bg-white rounded-2xl border border-taam-tile p-6 sm:p-8">
      <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal mb-5">
        Sık Sorulan Sorular
      </h2>
      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.q} className="pb-4 border-b border-taam-tile last:border-b-0 last:pb-0">
            <h3 className="font-accent font-bold text-sm sm:text-base text-taam-blue mb-1.5">
              {item.q}
            </h3>
            <p className="font-accent text-sm text-taam-gray leading-relaxed">{item.a}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function RelatedInternalLinks() {
  return (
    <nav
      aria-label="İlgili sayfalar"
      className="mt-10 p-6 rounded-2xl bg-white border border-taam-tile"
    >
      <div className="font-accent text-xs font-bold uppercase tracking-widest text-taam-gray mb-3">
        İlgili Sayfalar
      </div>
      <div className="flex flex-wrap gap-2.5 font-accent text-xs font-semibold">
        <Link to="/" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          TAAM Club Ana Sayfa
        </Link>
        <Link to="/menu" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          TAAM Club Menü
        </Link>
        <Link to="/about" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          TAAM Club Hakkında
        </Link>
        <Link to="/iletisim-ulasim" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          TAAM Club Nerede? (Ulaşım)
        </Link>
        <Link to="/blog/avmde-yemek-ve-dinlenme-molasi-tem-cadde-avm" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          TEM Cadde AVM Rehberi
        </Link>
        <Link to="/gaziosmanpasa-burger-restaurant" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          Gaziosmanpaşa Burger Restoranı
        </Link>
        <Link to="/blog" className="px-3.5 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors">
          Blog & Rehberler
        </Link>
      </div>
    </nav>
  );
}

function buildFaqSchema(path: string, items: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_CANONICAL_ORIGIN}${path}#faq`,
    mainEntity: items.map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  };
}

// ─── 1. /iletisim-ulasim (Hedef: "taam club nerede") ────────────────────────
export function LocationGuidePage() {
  const faq = [
    {
      q: 'TAAM Club nerede bulunuyor?',
      a: `TAAM Club, İstanbul Gaziosmanpaşa ilçesinde yer alır. Açık adres: ${BRAND_ENTITY.addressFull}`,
    },
    {
      q: 'TAAM Club çalışma saatleri nedir?',
      a: 'TAAM Club haftanın her günü (Pazartesi–Pazar) 08:00 ile 23:00 saatleri arasında açıktır.',
    },
    {
      q: 'Otopark ve ulaşım imkânı var mı?',
      a: 'TAAM Club, TEM Otoyolu (O-2) bağlantısı üzerindeki TEM Cadde AVM içinde yer alır; TEM Cadde AVM otopark imkânı ve toplu taşıma bağlantısıyla kolayca ulaşılabilir.',
    },
  ];

  return (
    <>
      <SEOHead
        title="TAAM Club Nerede? Adres, Harita ve Ulaşım | TAAM Club"
        description="TAAM Club nerede? İstanbul Gaziosmanpaşa adres, Google Haritalar yol tarifi, çalışma saatleri (08:00 – 23:00) ve ulaşım bilgileri."
        canonicalPath="/iletisim-ulasim"
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'İletişim & Ulaşım', item: '/iletisim-ulasim' },
        ]}
        schema={buildFaqSchema('/iletisim-ulasim', faq)}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — Adres, Harita ve Yol Tarifi
          </span>
          <h1 className="text-display-md text-white leading-none">
            TAAM Club Nerede? İletişim ve Ulaşım
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            TAAM Club, İstanbul’un Gaziosmanpaşa ilçesinde yer alan gurme smash burger, çıtır tavuk, taş fırın pizza ve kahvaltı restoranıdır. Haftanın her günü 08:00 – 23:00 saatleri arasında hizmet vermektedir.
          </p>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white rounded-2xl border border-taam-tile p-5">
              <MapPin size={20} className="text-taam-red mb-2" />
              <h2 className="font-accent font-bold text-xs uppercase tracking-widest text-taam-gray mb-1">
                Adres
              </h2>
              <p className="font-accent text-sm text-taam-charcoal">{BRAND_ENTITY.addressShort}</p>
              <p className="font-accent text-xs text-taam-gray mt-1">{BRAND_ENTITY.addressFull}</p>
            </div>
            <div className="bg-white rounded-2xl border border-taam-tile p-5">
              <Clock size={20} className="text-taam-red mb-2" />
              <h2 className="font-accent font-bold text-xs uppercase tracking-widest text-taam-gray mb-1">
                Çalışma Saatleri
              </h2>
              <p className="font-accent text-sm text-taam-charcoal font-semibold">
                {BRAND_ENTITY.hoursDisplayTr}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-taam-tile p-5">
              <Mail size={20} className="text-taam-red mb-2" />
              <h2 className="font-accent font-bold text-xs uppercase tracking-widest text-taam-gray mb-1">
                İletişim
              </h2>
              <p className="font-accent text-sm text-taam-charcoal">{BRAND_ENTITY.email}</p>
              <p className="font-accent text-xs text-taam-gray mt-1">{BRAND_ENTITY.phone}</p>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-taam-tile shadow-xs mb-8">
            <iframe
              src={BRAND_ENTITY.googleMapsEmbedUrl}
              width="100%"
              height="400"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title="TAAM Club Gaziosmanpaşa Google Haritası"
              className="w-full h-[320px] sm:h-[420px]"
            />
          </div>

          <div className="flex flex-wrap gap-3 mb-8">
            <a
              href={BRAND_ENTITY.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-taam btn-taam-primary text-sm px-6 py-3.5 inline-flex items-center gap-2"
            >
              Google Haritalar&apos;da Yol Tarifi Al
              <ArrowUpRight size={15} />
            </a>
            <ReservationCtaButton />
          </div>

          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-3 font-accent text-sm text-taam-gray leading-relaxed">
            <h2 className="font-display text-2xl text-taam-charcoal">Ulaşım ve TEM Cadde AVM Bilgisi</h2>
            <p>
              TAAM Club, İstanbul Gaziosmanpaşa Mevlana Mahallesi, 881. Sokak, No: 13 adresindeki <strong>TEM Cadde AVM</strong> içinde yer alır. TEM Otoyolu (O-2) bağlantısı üzerinden araçla kolayca ulaşılabilir ve TEM Cadde AVM otopark imkânından yararlanabilirsiniz.
            </p>
            <p>
              Konum, çalışma saatleri ve içerideki yemek seçenekleri için{' '}
              <Link to="/blog/avmde-yemek-ve-dinlenme-molasi-tem-cadde-avm" className="text-taam-blue font-semibold underline underline-offset-4 hover:text-taam-red">
                TEM Cadde AVM Rehberi
              </Link>{' '}
              sayfamızı inceleyebilirsiniz.
            </p>
            <p className="text-xs text-taam-light-gray pt-2">
              Son güncelleme: {BRAND_ENTITY.lastUpdated}
            </p>
          </section>

          <FaqBlock items={faq} />
          <RelatedInternalLinks />
        </div>
      </article>
    </>
  );
}

// ─── 2. /gaziosmanpasa-burger-restaurant (Hedef: "taam gaziosmanpaşa") ───────
export function GaziosmanpasaPage() {
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const faq = [
    {
      q: "TAAM Club Gaziosmanpaşa'da hangi yemekler var?",
      a: 'Menüde S/M/L gramaj seçenekli gurme smash burgerler, 24 saat marine çıtır tavuk ve kanatlar, rotisserie tavuk, 180 g hamurlu pizzalar, panuozzo, kahvaltı tabakları ve tatlılar bulunur.',
    },
    {
      q: 'Aile ve çocuklar için uygun seçenekler mevcut mu?',
      a: 'Evet. 4 kişilik Rotisserie Bütün Tavuk / Aile Kutusu ve yanında patates kızartması ile ayran içeren Çocuk Menüsü (Tavuk veya Et Burger) sunulmaktadır.',
    },
  ];

  return (
    <>
      <SEOHead
        title={isEn ? 'Smash Burger in Gaziosmanpasa | TAAM Club' : 'Gaziosmanpaşa Smash Burger | TAAM Club Menü'}
        description={
          isEn
            ? 'Handcrafted smash burgers, crispy chicken, pizza and family dining at TEM Cadde Mall, Gaziosmanpasa. Explore menu and directions.'
            : "Gaziosmanpaşa TEM Cadde AVM'de %100 yerli dana smash burger, çıtır tavuk ve aile sofraları. Güncel menü ve yol tarifi."
        }
        canonicalPath="/gaziosmanpasa-burger-restaurant"
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          { name: isEn ? 'TAAM Gaziosmanpasa' : 'TAAM Gaziosmanpaşa', item: toLocalizedPath('/gaziosmanpasa-burger-restaurant', lang) },
        ]}
        schema={buildFaqSchema('/gaziosmanpasa-burger-restaurant', faq)}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — Gaziosmanpaşa, İstanbul
          </span>
          <h1 className="text-display-md text-white leading-none">
            {isEn ? 'TAAM Gaziosmanpasa: Smash Burgers & Crispy Chicken' : 'TAAM Gaziosmanpaşa: Gurme Burger ve Çıtır Tavuk Restoranı'}
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            {isEn
              ? 'TAAM Club serves handcrafted smash burgers, 24-hour marinated crispy chicken, gourmet pizzas, panuozzo, and all-day breakfast at TEM Cadde Mall.'
              : 'TAAM Club, Gaziosmanpaşa’da taze çekilmiş etle hazırlanan smash burgerleri, 24 saat marine edilen çıtır tavuk çeşitleri, gurme pizzaları ve kahvaltı menüsüyle hizmet verir.'}
          </p>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl space-y-6">
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
            <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal">
              Gaziosmanpaşa&apos;da Neden TAAM Club?
            </h2>
            <p>
              Gaziosmanpaşa ve çevre ilçelerden (Eyüpsultan, Bayrampaşa, Sultangazi) kolayca ulaşılabilen TAAM Club, yerel şarküteri malzemelerini modern fast-casual mutfak teknikleriyle buluşturur. Kastamonu çemensiz pastırması, Kars kaşarı, Kars gravyeri ve Kastamonu siyez bulguru gibi yöresel malzemeler menünün karakterini belirler.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-taam-charcoal">
              <li><strong>Smash Burgerler:</strong> Kastamonu Ateşi, Trüflü Mantarlı, Beef Special, TAAM Burger (S 80 g / M 160 g / L 240 g)</li>
              <li><strong>Tavuk &amp; Rotisserie:</strong> 24 saat marinasyonlu Crispy Wings &amp; Pieces, Yarım/Bütün Rotisserie Tavuk</li>
              <li><strong>Taş Fırın:</strong> 180 g uzun fermentasyonlu Pizza ve Panuozzo çeşitleri</li>
              <li><strong>Tatlı &amp; Kahve:</strong> Tahin Cinnamon Roll, Sıcak Crumble, Bal Petekli Dondurma ve nitelikli kahveler</li>
            </ul>

            <h2 className="font-display text-2xl text-taam-charcoal pt-2">
              Bölgeden Nasıl Gelinir?
            </h2>
            <p>
              TEM Cadde AVM (Mevlana Mahallesi, 881. Sokak, No: 13) içinde bulunan TAAM Club’a TEM Otoyolu (O-2) bağlantısından araçla veya Mevlana Mahallesi güzergâhındaki toplu taşıma hatlarıyla kolayca ulaşabilirsiniz. Detaylı konum için{' '}
              <Link to="/blog/avmde-yemek-ve-dinlenme-molasi-tem-cadde-avm" className="text-taam-blue font-semibold underline underline-offset-4 hover:text-taam-red">
                TEM Cadde AVM Rehberi
              </Link>{' '}
              sayfamızı inceleyebilirsiniz.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <ReservationCtaButton />
              <Link to="/menu" className="btn-taam btn-taam-outline text-sm px-6 py-3.5 inline-flex items-center gap-2">
                Tüm Menüyü Gör <ArrowRight size={15} />
              </Link>
              <Link to="/iletisim-ulasim" className="btn-taam btn-taam-outline text-sm px-6 py-3.5">
                Harita &amp; Yol Tarifi
              </Link>
            </div>
            <p className="text-xs text-taam-light-gray pt-2">Son güncelleme: {BRAND_ENTITY.lastUpdated}</p>
          </section>

          <FaqBlock items={faq} />
          <RelatedInternalLinks />
        </div>
      </article>
    </>
  );
}

// ─── 3. /masterchef-guzide-restorani-nerede ─────────────────────────────────
export function MasterchefGuzideWherePage() {
  const faq = [
    {
      q: "MasterChef Güzide'nin restoranı nerede?",
      a: `MasterChef Türkiye 2019 yarışmacısı Güzide Mertcan'ın restoranı TAAM Club, İstanbul Gaziosmanpaşa'da yer alır. Açık adres: ${BRAND_ENTITY.addressFull}.`,
    },
    {
      q: "MasterChef Güzide Mertcan'ın restoranının adı ne?",
      a: 'Güzide Mertcan’a ait restoranın adı TAAM Club (TAAM by Güzide Mertcan)’dır. Resmi web sitesi www.taamclub.com ve Instagram hesabı @taamclub’dır.',
    },
    {
      q: "TAAM Club gerçekten Güzide Mertcan'ın mı?",
      a: 'Evet. TAAM Club, MasterChef Türkiye 2019 sezonunu 3. olarak tamamlayan şef ve işletmeci Güzide Mertcan’a ait olan ve kendi mutfak vizyonuyla hayata geçirdiği restorandır.',
    },
    {
      q: "MasterChef 2019 Güzide'nin mekanı hangi ilçede ve semtte?",
      a: 'TAAM Club, İstanbul Avrupa Yakası’nda, Gaziosmanpaşa ilçesi Mevlana Mahallesi (881. Sokak, No: 13) konumundadır.',
    },
    {
      q: 'TAAM Club saat kaçta açılıyor, kaçta kapanıyor?',
      a: `TAAM Club haftanın her günü 08:00 – 23:00 saatleri arasında hizmet verir. Güncel çalışma saatleri ve anlık yol tarifi Google Haritalar profilinden de görüntülenebilir.`,
    },
    {
      q: "Güzide Mertcan'ın restoranında ne yenir, menüde neler var?",
      a: 'TAAM Club menüsünde gurme smash burgerler, 24 saat marinasyonlu çıtır tavuk ve kanatlar, rotisserie tavuk, taş fırın pizza ve panuozzo çeşitleri, el yapımı soslar, kahvaltı tabakları ve tatlılar yer alır.',
    },
    {
      q: "TAAM Club telefon numarası ve iletişim bilgileri nedir?",
      a: `TAAM Club’a ${BRAND_ENTITY.phoneDisplay} telefon numarasından veya ${BRAND_ENTITY.email} e-posta adresinden ulaşabilirsiniz.`,
    },
  ];

  return (
    <>
      <SEOHead
        title="MasterChef Güzide'nin Restoranı Nerede? TAAM Club Adres"
        description="TAAM Club by Güzide Mertcan nerede? İstanbul Gaziosmanpaşa konum, Google Haritalar yol tarifi, çalışma saatleri (08:00 – 23:00) ve menü."
        canonicalPath="/masterchef-guzide-restorani-nerede"
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: "Güzide Mertcan'ın Restoranı Nerede?", item: '/masterchef-guzide-restorani-nerede' },
        ]}
        schema={buildFaqSchema('/masterchef-guzide-restorani-nerede', faq)}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — Konum &amp; Ziyaret Rehberi
          </span>
          <h1 className="text-display-md text-white leading-none">
            TAAM Club by Güzide Mertcan Nerede?
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            TAAM Club (by Güzide Mertcan), İstanbul Gaziosmanpaşa’da hizmet vermektedir. Haftanın her günü 08:00 – 23:00 saatleri arasında gurme burger, çıtır tavuk, taş fırın pizza, panuozzo ve kahvaltı menüsüyle misafirlerini ağırlar.
          </p>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl space-y-6">
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray">
            <h2 className="font-display text-2xl text-taam-charcoal">Hızlı Ziyaret Bilgileri</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <tbody className="divide-y divide-taam-tile">
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal w-1/3">Restoran Adı</th>
                    <td className="py-3">TAAM Club (by Güzide Mertcan)</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">İlçe / Şehir</th>
                    <td className="py-3">Gaziosmanpaşa, İstanbul</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Açık Adres</th>
                    <td className="py-3">{BRAND_ENTITY.addressFull}</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Çalışma Saatleri</th>
                    <td className="py-3 font-semibold text-taam-charcoal">{BRAND_ENTITY.hoursDisplayTr}</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">İletişim</th>
                    <td className="py-3">{BRAND_ENTITY.email} • {BRAND_ENTITY.phone}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-sm text-taam-charcoal bg-taam-blue/5 border border-taam-blue/15 rounded-xl p-4 leading-relaxed">
              {BRAND_ENTITY.founderNote}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={BRAND_ENTITY.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-taam btn-taam-primary text-sm px-6 py-3.5 inline-flex items-center gap-2"
              >
                Google Haritalar&apos;da Aç <ArrowUpRight size={15} />
              </a>
              <ReservationCtaButton />
              <Link to="/guzide-mertcan-kimdir" className="btn-taam btn-taam-outline text-sm px-6 py-3.5">
                Güzide Mertcan Kimdir?
              </Link>
            </div>
            <p className="text-xs text-taam-light-gray">Son güncelleme: {BRAND_ENTITY.lastUpdated}</p>
          </section>

          <div className="rounded-2xl overflow-hidden border border-taam-tile">
            <iframe
              src={BRAND_ENTITY.googleMapsEmbedUrl}
              width="100%"
              height="380"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              title="TAAM Club Konum Haritası"
              className="w-full h-[320px] sm:h-[380px]"
            />
          </div>

          <FaqBlock items={faq} />
          <RelatedInternalLinks />
        </div>
      </article>
    </>
  );
}

// ─── 4. /guzide-mertcan (Hedef: "güzide mertcan restaurant") ───────────────
export function GuzideMertcanPage() {
  const faq = [
    {
      q: 'Güzide Mertcan kimdir?',
      a: 'Güzide Mertcan, 2 Nisan 1988 İzmir doğumlu, Celal Bayar Üniversitesi mezunu şef, restoran işletmecisi ve yazardır. TV8’de yayınlanan MasterChef Türkiye 2019 sezonunu 3. olarak tamamlamış, 2023’te MasterChef All Star’da yer almış ve "Bal Kabaklı Cheesecake" adlı kitabı yayımlanmıştır.',
    },
    {
      q: "Güzide Mertcan'ın restoranı hangisi?",
      a: `Güzide Mertcan’ın restoranı, İstanbul Gaziosmanpaşa Mevlana Mahallesi’nde bulunan TAAM Club (TAAM by Güzide Mertcan)’dır.`,
    },
    {
      q: "Güzide Mertcan'ın burgercisi nerede?",
      a: `TAAM Club, Mevlana Mahallesi, 881. Sokak, No: 13, Gaziosmanpaşa / İstanbul adresinde hizmet vermektedir. Her gün 08:00 – 23:00 açıktır.`,
    },
  ];

  const personSchema = [
    {
      '@type': 'Person',
      '@id': `${SITE_CANONICAL_ORIGIN}/guzide-mertcan#person`,
      name: 'Güzide Mertcan',
      birthDate: '1988-04-02',
      birthPlace: { '@type': 'Place', name: 'İzmir, Türkiye' },
      alumniOf: { '@type': 'CollegeOrUniversity', name: 'Celal Bayar Üniversitesi' },
      jobTitle: 'Kurucu Şef, Restoran Sahibi ve Yazar',
      description:
        'MasterChef Türkiye 2019 3.’sü, MasterChef All Star (2023) yarışmacısı, "Bal Kabaklı Cheesecake" kitabının yazarı ve İstanbul Gaziosmanpaşa’daki TAAM Club restoranının kurucusu ve sahibidir.',
      worksFor: { '@id': `${SITE_CANONICAL_ORIGIN}/#organization` },
      affiliation: { '@id': `${SITE_CANONICAL_ORIGIN}/#organization` },
    },
    buildFaqSchema('/guzide-mertcan', faq),
  ];

  return (
    <>
      <SEOHead
        title="Güzide Mertcan & TAAM Club | MasterChef 2019 Restoranı"
        description="MasterChef Türkiye 2019 3.'sü Güzide Mertcan'a ait TAAM Club restoranı: biyografi, mutfak vizyonu, Gaziosmanpaşa adres ve menü."
        canonicalPath="/guzide-mertcan"
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'Güzide Mertcan', item: '/guzide-mertcan' },
        ]}
        schema={personSchema}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — TAAM Club by Güzide Mertcan
          </span>
          <h1 className="text-display-md text-white leading-none">
            Güzide Mertcan ve TAAM Club
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            TAAM Club, MasterChef Türkiye 2019 sezonunun unutulmaz isimlerinden Güzide Mertcan’a ait olan; İstanbul Gaziosmanpaşa’da yerel Türk malzemelerini çağdaş fast-casual mutfak anlayışıyla bir araya getiren restorandır.
          </p>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl space-y-6">
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
            <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal">
              Güzide Mertcan Kimdir? MasterChef 2019&apos;dan TAAM Club&apos;a
            </h2>
            <p>{BRAND_ENTITY.founderNote}</p>
            <p>
              2 Nisan 1988’de İzmir’de doğan ve Celal Bayar Üniversitesi’nden mezun olan Güzide Mertcan, mutfak tutkusunu profesyonel seviyeye taşıyarak katıldığı <strong>MasterChef Türkiye 2019</strong> sezonunda son üçe kalarak yarışmayı 3. sırada tamamladı. 2023 yılında <strong>MasterChef All Star</strong> kadrosunda da yer alan Mertcan, mutfak ve işletmecilik yolculuğunun yanı sıra <em>&ldquo;Bal Kabaklı Cheesecake&rdquo;</em> adlı kitabıyla yazarlık alanında da iz bıraktı.
            </p>
            <p>
              Bugün İstanbul Gaziosmanpaşa Mevlana Mahallesi’nde misafirlerini ağırlayan <strong>TAAM Club</strong>, Güzide Mertcan’ın temiz malzeme, özgün sos dengesi ve samimi sofra anlayışını modern burger, çıtır tavuk ve taş fırın lezzetleriyle buluşturmaktadır.
            </p>

            <h2 className="font-display text-2xl text-taam-charcoal pt-2">
              TAAM Club Menüsündeki Yöresel Dokunuşlar
            </h2>
            <p>
              Menüde Kastamonu çemensiz pastırması, Kastamonu sucuğu, Kastamonu ata tohumu siyez bulguru, Kars kaşarı, Kars gravyeri ve İzmir tulum peyniri gibi seçilmiş yöresel ürünler modern reçetelerle sunulur.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/menu" className="btn-taam btn-taam-primary text-sm px-6 py-3.5">
                Menüyü İncele
              </Link>
              <Link to="/masterchef-guzide-restorani-nerede" className="btn-taam btn-taam-outline text-sm px-6 py-3.5">
                Restoran Nerede?
              </Link>
              <ReservationCtaButton />
            </div>
            <p className="text-xs text-taam-light-gray">Son güncelleme: {BRAND_ENTITY.lastUpdated}</p>
          </section>

          <FaqBlock items={faq} />
          <RelatedInternalLinks />
        </div>
      </article>
    </>
  );
}

// ─── 5. /taam-club-nedir (AEO / GEO Entity & Kelime Anlamı Sayfası) ─────────
export function BrandFactsPage() {
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const faq = isEn
    ? [
        {
          q: 'What does TAAM mean?',
          a: 'TAAM comes from the Arabic-origin word "ta’âm" (طعام), also used in classic Turkish, meaning food, nourishment, flavor, and the blessing of a shared table.',
        },
        {
          q: 'What is TAAM Club?',
          a: 'TAAM Club (Taam by Güzide Mertcan) is a modern fast-casual restaurant and gastro-market in Gaziosmanpaşa, Istanbul (TEM Cadde AVM), serving smash burgers, 24-hour marinated crispy chicken, rotisserie chicken, 72-hour cold-fermented pizza, panuozzo, breakfast, and desserts.',
        },
        {
          q: 'How is TAAM spelled and pronounced?',
          a: 'TAAM is spelled with a double "A" (reflecting the long vowel in "ta’âm") and pronounced with a long "a". Even when searched as "Tamm" or "Taam Restaurant", the official brand name is TAAM Club.',
        },
        {
          q: 'Where is TAAM Club located?',
          a: `TAAM Club is located in Gaziosmanpaşa, Istanbul at ${BRAND_ENTITY.addressFull} (TEM Cadde AVM), open daily 08:00 – 23:00.`,
        },
      ]
    : [
        {
          q: 'TAAM ne demek?',
          a: 'TAAM, Arapça kökenli "ta’âm" (طعام) kelimesinden gelir ve Türkçede de "yemek, aş, lezzet, sofra nimeti" anlamını taşır. TAAM Club markası, herkesin aynı sofrada keyifle buluştuğu özenli yemek kültürü fikriyle bu köklü kelimeden adını almıştır.',
        },
        {
          q: 'TAAM Club nedir?',
          a: 'TAAM Club (Taam by Güzide Mertcan), İstanbul Gaziosmanpaşa TEM Cadde AVM’de hizmet veren; gurme smash burger, 24 saat marine çıtır tavuk, rotisserie çevirme tavuk, 72 saat soğuk fermantasyon pizza, panuozzo, kahvaltı ve tatlı sunan modern yemek kulübü ve gastro-markettir.',
        },
        {
          q: 'TAAM nasıl okunur ve yazılır?',
          a: 'Kelime, kökenindeki uzun "a" sesini yansıtacak şekilde çift "A" ile "TAAM" (Ta-am) olarak yazılır ve okunur. Aramalarda zaman zaman "Tamm", "Tam Club" veya "Taam Restaurant" şeklinde yazılsa da işletmenin resmî adı TAAM Club’tır.',
        },
        {
          q: 'TAAM Club nerede bulunur?',
          a: `İstanbul Gaziosmanpaşa’da TEM Cadde AVM içinde yer alır. Açık adres: ${BRAND_ENTITY.addressFull}`,
        },
        {
          q: 'TAAM Club menüsünde neler var?',
          a: 'Signature & Classic Smash Burgerler (S/M/L), Tavuk Burgerler, Çıtır Kanat & Parçalar, Rotisserie Tavuk, 72 saat dinlendirilmiş hamurlu Pizzalar, Panuozzo, Çocuk Menüsü, Salata Bar & Garnitürler, 08:00 Kahvaltı Tabakları ve Tatlılar yer alır.',
        },
      ];

  const pageSchemas = [
    {
      '@type': 'DefinedTerm',
      '@id': `${SITE_CANONICAL_ORIGIN}/taam-club-nedir#term`,
      name: 'TAAM (Ta’âm)',
      alternateName: ['Taam', 'Ta’âm', 'TAAM Club', 'Taam Restaurant'],
      description:
        'Arapça kökenli "ta’âm" (طعام) kelimesinden gelen, Türkçede "yemek, lezzet, sofra nimeti" anlamına sahip köklü sözcük ve Güzide Mertcan’ın İstanbul Gaziosmanpaşa’da kurduğu TAAM Club restoranının adı.',
      inDefinedTermSet: `${SITE_CANONICAL_ORIGIN}/taam-club-nedir`,
    },
    buildFaqSchema('/taam-club-nedir', faq),
  ];

  return (
    <>
      <SEOHead
        title={isEn ? 'What Does TAAM Mean? TAAM Club Concept & Story' : 'TAAM Ne Demek? TAAM Nedir, Anlamı ve TAAM Club Hikâyesi'}
        description={
          isEn
            ? 'What does TAAM mean? Rooted in the Arabic-origin word "ta’âm" (food & flavor), discover TAAM Club by Güzide Mertcan in Gaziosmanpasa, Istanbul.'
            : 'TAAM ne demek? Arapça kökenli "ta’âm" (yemek, lezzet, sofra nimeti) anlamı, nasıl okunur ve Güzide Mertcan’ın TAAM Club konsepti hakkında her şey.'
        }
        canonicalPath="/taam-club-nedir"
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          { name: isEn ? 'What Does TAAM Mean?' : 'TAAM Ne Demek? TAAM Nedir?', item: toLocalizedPath('/taam-club-nedir', lang) },
        ]}
        schema={pageSchemas}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            {isEn ? '— Meaning, Origin & Brand Concept' : '— Kelime Anlamı, Köken & Marka Konsepti'}
          </span>
          <h1 className="text-display-md text-white leading-none">
            {isEn ? 'What Does TAAM Mean? TAAM Club Concept' : 'TAAM Ne Demek? TAAM Nedir ve TAAM Club Konsepti'}
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            {isEn
              ? 'TAAM comes from the Arabic-origin word "ta’âm" (طعام), meaning food, nourishment, and shared flavor. Inspired by this heritage, TAAM Club (by Güzide Mertcan) in Gaziosmanpaşa, Istanbul unites smash burgers, crispy chicken, pizza, panuozzo, and breakfast at one table.'
              : 'TAAM, Arapça kökenli "ta’âm" (طعام) kelimesinden gelir ve Türkçede de "yemek, aş, lezzet, sofra nimeti" anlamını taşır. Bu köklü anlamdan ilham alan TAAM Club (Taam by Güzide Mertcan), İstanbul Gaziosmanpaşa TEM Cadde AVM’de farklı damak zevklerini tek sofrada buluşturan modern yemek kulübüdür.'}
          </p>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl space-y-6">
          {/* AEO Direct Meaning & Pronunciation Card */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal">
              {isEn ? 'Origin of the Word "TAAM" & How It Is Spelled' : 'TAAM Kelimesinin Kökeni, Anlamı ve Okunuşu'}
            </h2>
            <p className="font-accent text-sm text-taam-gray leading-relaxed">
              {isEn
                ? 'Derived from the Arabic word "ta’âm" (طعام) and preserved in classic Turkish literature, "taam" means meal, wholesome food, and the joy of sharing a table. Choosing TAAM as the restaurant’s name reflects our core philosophy: honest ingredients, unhurried hospitality, and a menu where every guest at the table finds a dish they genuinely love.'
                : 'Arapça "ta’âm" (طعام) kökünden dilimize geçen "taam" kelimesi; Türk Dil Kurumu sözlüklerinde de yer aldığı üzere "yemek, aş, yenilen nimet ve lezzet" anlamına gelir. Markamıza TAAM adını verirken yalnızca hızlı bir öğün değil; özenli malzeme, açık mutfak disiplini ve herkesin aynı masada mutlu olabileceği bereketli bir sofra kültürünü yansıtmayı amaçladık.'}
            </p>
            <div className="rounded-xl bg-taam-off-white border border-taam-tile p-4 sm:p-5 space-y-1.5">
              <h3 className="font-accent font-bold text-sm text-taam-charcoal">
                {isEn ? 'How Is TAAM Spelled and Pronounced?' : 'TAAM Nasıl Okunur ve Yazılır?'}
              </h3>
              <p className="font-accent text-xs sm:text-sm text-taam-gray leading-relaxed">
                {isEn
                  ? 'TAAM is written with a double "A" to preserve the long vowel in "ta’âm" (pronounced "Ta-am"). While guests occasionally search for "Tamm", "Tamm Restaurant", or "Taam Restaurant", the official brand name is TAAM Club (Taam by Güzide Mertcan).'
                  : 'Kökenindeki uzun "a" sesini korumak için çift "A" harfiyle TAAM (Ta-am) şeklinde yazılır ve okunur. İnternet aramalarında zaman zaman "Tamm", "Tamm Restaurant", "Tam Club" veya "Taam Restaurant" biçiminde aransa da markamızın resmî adı TAAM Club (Taam by Güzide Mertcan)’dır.'}
              </p>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8">
            <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal mb-4">
              Temel Marka Bilgileri
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-accent text-sm">
                <tbody className="divide-y divide-taam-tile">
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal w-1/3">Resmî Marka Adı</th>
                    <td className="py-3 text-taam-gray">TAAM Club (by Güzide Mertcan)</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Mutfak Türü</th>
                    <td className="py-3 text-taam-gray">{BRAND_ENTITY.cuisine.join(', ')}</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Konum &amp; Adres</th>
                    <td className="py-3 text-taam-gray">
                      {BRAND_ENTITY.addressShort} — {BRAND_ENTITY.addressFull}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Çalışma Saatleri</th>
                    <td className="py-3 text-taam-charcoal font-semibold">{BRAND_ENTITY.hoursDisplayTr}</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Fiyat Aralığı</th>
                    <td className="py-3 text-taam-gray">{BRAND_ENTITY.priceRange} (Orta-Üst Fast-Casual)</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Açılış Yılı</th>
                    <td className="py-3 text-taam-gray">{BRAND_ENTITY.openingYear}</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Kurucu / Sahiplik</th>
                    <td className="py-3 text-taam-gray">{BRAND_ENTITY.founderNote}</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">İletişim</th>
                    <td className="py-3 text-taam-gray">
                      {BRAND_ENTITY.email} • {BRAND_ENTITY.phone} •{' '}
                      <a href={BRAND_ENTITY.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-taam-blue underline">
                        @taamclub
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="font-accent text-xs text-taam-light-gray mt-4">
              Son güncelleme: {BRAND_ENTITY.lastUpdated}
            </p>
          </section>

          <FaqBlock items={faq} />
          <RelatedInternalLinks />
        </div>
      </article>
    </>
  );
}

// ─── 6. /en & /restaurant (Hedef: "taam restaurant" — English + hreflang) ───
export function EnglishRestaurantPage() {
  return (
    <>
      <SEOHead
        title="TAAM Restaurant Istanbul | Gourmet Smash Burgers & Crispy Chicken"
        description="TAAM Club (TAAM Restaurant) in Gaziosmanpaşa, Istanbul: gourmet smash burgers, 24-hour marinated crispy chicken, stone-oven pizza, panuozzo, and breakfast. Open daily 08:00 – 23:00."
        canonicalPath="/en"
        breadcrumbs={[
          { name: 'Home', item: '/' },
          { name: 'TAAM Restaurant (EN)', item: '/en' },
        ]}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — Istanbul, Turkey • Open Daily 08:00 – 23:00
          </span>
          <h1 className="text-display-md text-white leading-none">
            TAAM Restaurant — Gourmet Burgers &amp; Crispy Chicken in Istanbul
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            TAAM Club (TAAM Restaurant, by Güzide Mertcan) is a fast-casual gourmet restaurant in Gaziosmanpaşa, Istanbul, serving fresh S/M/L smash burgers, 24-hour marinated crispy chicken, rotisserie chicken, stone-oven pizzas, panuozzo sandwiches, breakfast plates, and artisanal desserts.
          </p>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl space-y-6">
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
            <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal">
              Menu Highlights &amp; Practical Information
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-taam-charcoal">
              <li><strong>Signature Smash Burgers:</strong> Kastamonu Fire, Truffle Mushroom, Beef Special, TAAM Burger (80 g / 160 g / 240 g)</li>
              <li><strong>Chicken &amp; Rotisserie:</strong> Crispy Wings, 24-hour Crispy Chicken Pieces, Half &amp; Whole Rotisserie Chicken</li>
              <li><strong>Stone-Oven Pizza &amp; Panuozzo:</strong> 180 g long-fermented dough pizzas (including Dubai Pizza) &amp; 4 Panuozzo varieties</li>
              <li><strong>Opening Hours:</strong> {BRAND_ENTITY.hoursDisplayEn}</li>
              <li><strong>Location:</strong> Gaziosmanpaşa, Istanbul — {BRAND_ENTITY.addressFull}</li>
            </ul>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/menu" className="btn-taam btn-taam-red text-sm px-6 py-3.5">
                Explore Full Menu
              </Link>
              <a
                href={BRAND_ENTITY.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-taam btn-taam-outline text-sm px-6 py-3.5 inline-flex items-center gap-2"
              >
                Google Maps Directions <ArrowUpRight size={15} />
              </a>
              <Link to="/" className="btn-taam btn-taam-outline text-sm px-6 py-3.5">
                Türkçe Sürüm
              </Link>
            </div>
            <p className="text-xs text-taam-light-gray">Last updated: {BRAND_ENTITY.lastUpdated}</p>
          </section>
        </div>
      </article>
    </>
  );
}

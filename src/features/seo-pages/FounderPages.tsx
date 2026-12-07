import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  ChefHat,
  ExternalLink,
  GraduationCap,
  Heart,
  MapPin,
  Newspaper,
  Utensils,
  Video,
} from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { BRAND_ENTITY, SITE_CANONICAL_ORIGIN } from '@/features/blog/posts';

const FOUNDER_LINKS = {
  instagram: 'https://www.instagram.com/guzidemertcan/?hl=tr',
  youtube: 'https://www.youtube.com/@Guzide_Mertcan',
  eksisozluk: 'https://eksisozluk.com/guzide-mertcan--6165025',
  cnnturk:
    'https://www.cnnturk.com/magazin/masterchef-guzide-kimdir-guzide-mertcan-kac-yasinda-guzide-mertcan-restorani-nerede-1747391',
  milligazete:
    'https://www.milligazete.com.tr/guzide-mertcan-kimdir-kac-yasinda-nereli-guzide-mertcanin-yeni-meslegi-ne-masterchefte-kacinci-olmustu',
  sozcuBook:
    'https://www.sozcu.com.tr/masterchef-yarismacisinin-yeni-gelir-kapisi-sasirtti-bu-kez-ask-romani-yazdi-p384258',
  egetelgraf:
    'https://www.egetelgraf.com/masterchefin-eski-yarismacisi-guzide-mertcan-yazar-oldu-romaninin-adi-dikkat-cekti',
  milliyet:
    'https://www.milliyet.com.tr/galeri/guzide-mertcan-kimdir-masterchef-konugu-ve-eski-yarismaci-guzide-mertcan-kac-yasinda-aslen-nereli-esi-kim-7251413',
  hurriyet:
    'https://www.hurriyet.com.tr/galeri-masterchef-guzide-kimdir-kac-yasinda-nereli-masterchef-all-star-yarismacisi-guzide-mertcanin-esi-kim-iste-hayati-ve-biyografisi-42299845',
  sabah:
    'https://www.sabah.com.tr/medya/masterchef-guzide-kimdir-nereli-guzide-mertcanin-asil-meslegi-nedir-4840304',
  sozcuBio:
    'https://www.sozcu.com.tr/masterchef-guzide-mertcan-kimdir-esi-ne-is-yapiyor-wp5512147',
};

const FOUNDER_SAME_AS = [
  FOUNDER_LINKS.instagram,
  FOUNDER_LINKS.youtube,
  FOUNDER_LINKS.eksisozluk,
  FOUNDER_LINKS.cnnturk,
  FOUNDER_LINKS.milligazete,
  FOUNDER_LINKS.sozcuBook,
  FOUNDER_LINKS.egetelgraf,
  FOUNDER_LINKS.milliyet,
  FOUNDER_LINKS.hurriyet,
];

const PRESS_AND_SOCIAL_SOURCES = [
  {
    label: 'Instagram (@guzidemertcan)',
    category: 'Resmi Hesap',
    url: FOUNDER_LINKS.instagram,
    desc: 'Güzide Mertcan’ın resmi Instagram hesabı, tarifler ve TAAM Club paylaşımları.',
  },
  {
    label: 'YouTube (@Guzide_Mertcan)',
    category: 'Resmi Kanal',
    url: FOUNDER_LINKS.youtube,
    desc: 'Dünya mutfağı tarifleri, pratik yemekler, aile yaşamı ve sohbet videoları.',
  },
  {
    label: 'CNN Türk — Güzide Mertcan & Restoranı',
    category: 'Basın',
    url: FOUNDER_LINKS.cnnturk,
    desc: 'MasterChef Güzide kimdir, kaç yaşında ve restoranı nerede?',
  },
  {
    label: 'Milli Gazete — Biyografi ve Kariyer',
    category: 'Basın',
    url: FOUNDER_LINKS.milligazete,
    desc: 'Güzide Mertcan’ın eğitimi, mesleği ve MasterChef derecesi.',
  },
  {
    label: 'Ekşi Sözlük — Güzide Mertcan',
    category: 'Topluluk',
    url: FOUNDER_LINKS.eksisozluk,
    desc: 'Güzide Mertcan hakkında izleyici ve okur değerlendirmeleri.',
  },
  {
    label: 'Sözcü — Bal Kabaklı Cheesecake Romanı',
    category: 'Basın',
    url: FOUNDER_LINKS.sozcuBook,
    desc: 'Ephesus Yayınları’ndan çıkan ilk romanı ve yazarlık adımı.',
  },
  {
    label: 'Ege Telgraf — Yazarlık Kariyeri',
    category: 'Basın',
    url: FOUNDER_LINKS.egetelgraf,
    desc: 'Bal Kabaklı Cheesecake romanı hakkında haber.',
  },
  {
    label: 'Milliyet — MasterChef Konukluk & Biyografi',
    category: 'Basın',
    url: FOUNDER_LINKS.milliyet,
    desc: 'MasterChef Türkiye ve All Star serüveni özeti.',
  },
];

function FounderPersonJsonLd(pageUrl: string) {
  return {
    '@type': 'Person',
    '@id': `${SITE_CANONICAL_ORIGIN}/kurucu-hakkinda#person`,
    name: 'Güzide Mertcan',
    alternateName: ['MasterChef Güzide', 'Güzide Mertcan TAAM Club'],
    url: pageUrl,
    image: `${SITE_CANONICAL_ORIGIN}/images/founder/guzide-mertcan-2.jpg`,
    birthDate: '1988-04-02',
    birthPlace: {
      '@type': 'Place',
      name: 'İzmir, Türkiye',
    },
    nationality: 'TR',
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Manisa Celal Bayar Üniversitesi — Peyzaj Bölümü',
    },
    jobTitle: 'Kurucu Şef, Restoran İşletmecisi, İçerik Üreticisi ve Yazar',
    description:
      '2 Nisan 1988 İzmir doğumlu; MasterChef Türkiye 2019 3.\'sü, MasterChef All Star (2023) yarışmacısı, İstanbul Gaziosmanpaşa\'daki TAAM Club restoranının kurucusu ve "Bal Kabaklı Cheesecake" romanının yazarı.',
    spouse: {
      '@type': 'Person',
      name: 'Mustafa Mertcan',
      jobTitle: 'DOF Robotik Kurucusu ve Yönetim Kurulu Başkanı',
    },
    worksFor: { '@id': `${SITE_CANONICAL_ORIGIN}/#organization` },
    affiliation: { '@id': `${SITE_CANONICAL_ORIGIN}/#organization` },
    sameAs: FOUNDER_SAME_AS,
  };
}

function FounderBookJsonLd() {
  return {
    '@type': 'Book',
    name: 'Bal Kabaklı Cheesecake',
    author: { '@id': `${SITE_CANONICAL_ORIGIN}/kurucu-hakkinda#person` },
    publisher: {
      '@type': 'Organization',
      name: 'Ephesus Yayınları',
    },
    genre: ['Aşk', 'Dram', 'Kurgu Edebiyat'],
    inLanguage: 'tr-TR',
    description:
      'Güzide Mertcan’ın Ephesus Yayınları etiketiyle yayımlanan, hikayesi Fransa’ya uzanan aşk ve dram türündeki ilk romanı.',
  };
}

function FounderInternalLinks() {
  return (
    <div className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8">
      <h2 className="font-display text-xl text-taam-charcoal mb-4">İlgili TAAM Club Sayfaları</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm font-accent">
        <Link
          to="/kurucu-hakkinda"
          className="p-3.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 transition-colors flex items-center justify-between text-taam-charcoal font-medium"
        >
          <span>Kurucu Hakkında</span>
          <ArrowRight size={15} className="text-taam-blue" />
        </Link>
        <Link
          to="/guzide-mertcan-kimdir"
          className="p-3.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 transition-colors flex items-center justify-between text-taam-charcoal font-medium"
        >
          <span>Güzide Mertcan Kimdir?</span>
          <ArrowRight size={15} className="text-taam-blue" />
        </Link>
        <Link
          to="/masterchef-guzide-restorani-nerede"
          className="p-3.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 transition-colors flex items-center justify-between text-taam-charcoal font-medium"
        >
          <span>Restoran Nerede?</span>
          <ArrowRight size={15} className="text-taam-blue" />
        </Link>
        <Link
          to="/menu"
          className="p-3.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 transition-colors flex items-center justify-between text-taam-charcoal font-medium"
        >
          <span>TAAM Club Menü</span>
          <ArrowRight size={15} className="text-taam-blue" />
        </Link>
        <Link
          to="/iletisim-ulasim"
          className="p-3.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 transition-colors flex items-center justify-between text-taam-charcoal font-medium"
        >
          <span>Adres &amp; Yol Tarifi</span>
          <ArrowRight size={15} className="text-taam-blue" />
        </Link>
        <Link
          to="/blog"
          className="p-3.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 transition-colors flex items-center justify-between text-taam-charcoal font-medium"
        >
          <span>TAAM Club Blog</span>
          <ArrowRight size={15} className="text-taam-blue" />
        </Link>
      </div>
    </div>
  );
}

// ─── 1. /kurucu-hakkinda ─────────────────────────────────────────────────────
export function FounderAboutPage() {
  const pageUrl = `${SITE_CANONICAL_ORIGIN}/kurucu-hakkinda`;
  const ogImage = `${SITE_CANONICAL_ORIGIN}/images/founder/guzide-mertcan-2.jpg`;

  const faq = [
    {
      q: 'TAAM Club’ın kurucusu kimdir?',
      a: 'TAAM Club’ın kurucusu ve sahibi, MasterChef Türkiye 2019 sezonunu üçüncü olarak tamamlayan şef, restoran işletmecisi, içerik üreticisi ve yazar Güzide Mertcan’dır.',
    },
    {
      q: 'TAAM Club konsepti nedir ve nerededir?',
      a: 'TAAM Club, İstanbul Gaziosmanpaşa’da (TEM Cadde AVM / Mevlana Mahallesi, 881. Sokak, No: 13) gastro-market, restoran ve cafe & bakery konseptlerini bir araya getiren mekandır. Menüde artizan pizzalar, smash burgerler, çevirme/çıtır tavuk çeşitleri, kahvaltı tabakları ve el yapımı tatlılar yer alır.',
    },
    {
      q: 'Güzide Mertcan’ın romanının adı nedir?',
      a: 'Güzide Mertcan’ın Ephesus Yayınları etiketiyle yayımlanan, hikayesi Fransa’ya uzanan aşk ve dram türündeki ilk romanının adı "Bal Kabaklı Cheesecake"tir.',
    },
  ];

  const schemas = [
    {
      '@type': 'ProfilePage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'Kurucu Hakkında: Güzide Mertcan | TAAM Club',
      mainEntity: { '@id': `${SITE_CANONICAL_ORIGIN}/kurucu-hakkinda#person` },
      dateModified: BRAND_ENTITY.lastUpdated,
      inLanguage: 'tr-TR',
    },
    FounderPersonJsonLd(pageUrl),
    FounderBookJsonLd(),
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];

  return (
    <>
      <SEOHead
        title="Kurucu Hakkında: Güzide Mertcan | TAAM Club"
        description="TAAM Club kurucusu Güzide Mertcan: MasterChef 2019 3.'lüğü, TEM Cadde AVM Gaziosmanpaşa restoran konsepti, Bal Kabaklı Cheesecake romanı ve resmi hesapları."
        canonicalPath="/kurucu-hakkinda"
        ogType="profile"
        ogImage={ogImage}
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'Kurucu Hakkında', item: '/kurucu-hakkinda' },
        ]}
        schema={schemas}
      />

      {/* Hero */}
      <section className="bg-taam-blue pt-24 pb-16 md:pt-32 md:pb-20 text-white">
        <div className="container-taam max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-7">
              <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-3">
                — Kurucu Hakkında · TAAM Club
              </span>
              <h1 className="text-display-md text-white leading-none">
                Güzide Mertcan
              </h1>
              <p className="font-accent text-white/85 text-sm sm:text-base mt-5 leading-relaxed">
                Güzide Mertcan, 2 Nisan 1988&apos;de İzmir&apos;de doğmuş; <strong>MasterChef Türkiye 2019</strong> ile tanındıktan sonra kariyerini restoran işletmeciliği (<strong>TAAM Club</strong>), dijital içerik üreticiliği ve yazarlıkla genişletmiş bir isimdir.
              </p>
              <div className="flex flex-wrap gap-3 mt-6">
                <a
                  href={FOUNDER_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-taam btn-taam-red text-xs sm:text-sm px-5 py-3 inline-flex items-center gap-2"
                >
                  Instagram @guzidemertcan <ArrowUpRight size={15} />
                </a>
                <a
                  href={FOUNDER_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-taam btn-taam-outline-white text-xs sm:text-sm px-5 py-3 inline-flex items-center gap-2"
                >
                  YouTube Kanalı <ArrowUpRight size={15} />
                </a>
              </div>
            </div>

            <div className="md:col-span-5">
              <div className="rounded-2xl overflow-hidden border-2 border-white/15 shadow-2xl bg-taam-charcoal aspect-[4/4]">
                <img
                  src="/images/founder/guzide-mertcan-1.jpg"
                  alt="TAAM Club kurucusu Güzide Mertcan portre fotoğrafı"
                  width={800}
                  height={800}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-5xl space-y-8">
          {/* Eğitim & Yarışma Öncesi */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
            <div className="flex items-center gap-3 text-taam-blue">
              <GraduationCap size={22} />
              <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal">
                Eğitimi ve Yarışma Öncesi Kariyeri
              </h2>
            </div>
            <p>
              <strong>Üniversite eğitimi:</strong> 2 Nisan 1988&apos;de İzmir&apos;de dünyaya gelen Güzide Mertcan, yükseköğrenimini <strong>Manisa Celal Bayar Üniversitesi Peyzaj Bölümü</strong>&apos;nde tamamladı.
            </p>
            <p>
              <strong>Tekstil ve güzellik sektörü:</strong> İstanbul&apos;a taşındıktan sonra ablasıyla ortak bir tekstil firması kurarak abiye ve günlük giyim üretimi gerçekleştirdi. Ayrıca uzman estetisyenlik eğitimi alarak bu alanda da profesyonel olarak çalıştı.
            </p>
          </section>

          {/* MasterChef Serüveni */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 font-accent text-sm text-taam-gray leading-relaxed">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-4">
                <div className="flex items-center gap-3 text-taam-blue">
                  <Award size={22} />
                  <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal">
                    MasterChef Türkiye Serüveni
                  </h2>
                </div>
                <p>
                  <strong>2019 Sezonu:</strong> TV8 ekranlarında yayınlanan <strong>MasterChef Türkiye 2019</strong> sezonunda sakin tavrı, disiplinli çalışma stili ve tabak estetiğiyle izleyicilerin büyük beğenisini kazandı. Cemre Uyanık&apos;ın şampiyon olduğu sezonu <strong>üçüncü sırada</strong> tamamlayarak son üçe adını yazdırdı.
                </p>
                <p>
                  <strong>MasterChef All Star (2023) ve Konukluklar:</strong> 2023 yılında düzenlenen <strong>MasterChef All Star</strong> kadrosunda yeniden yarıştı ve sonraki sezonlarda programa konuk olarak katılarak mutfak deneyimini paylaşmaya devam etti.
                </p>
                <Link
                  to="/guzide-mertcan-kimdir"
                  className="inline-flex items-center gap-1.5 text-taam-blue font-semibold hover:underline"
                >
                  Güzide Mertcan Kimdir? Detaylı Biyografi ve SSS <ArrowRight size={15} />
                </Link>
              </div>
              <div className="md:col-span-5">
                <div className="rounded-xl overflow-hidden border border-taam-tile aspect-[16/10]">
                  <img
                    src="/images/founder/guzide-mertcan-3.jpg"
                    alt="Güzide Mertcan MasterChef Türkiye şef ceketiyle"
                    loading="lazy"
                    width={800}
                    height={500}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* TAAM Club & Yazarlık & Dijital */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
              <div className="flex items-center gap-3 text-taam-blue">
                <Utensils size={22} />
                <h2 className="font-display text-2xl text-taam-charcoal">TAAM Club Konsepti</h2>
              </div>
              <div className="rounded-xl overflow-hidden border border-taam-tile aspect-[16/9]">
                <img
                  src="/images/founder/guzide-mertcan-2.jpg"
                  alt="Güzide Mertcan — TAAM Club kurucusu"
                  loading="lazy"
                  width={800}
                  height={450}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <p>
                İstanbul Gaziosmanpaşa&apos;da (<strong>TEM Cadde AVM / Mevlana Mahallesi, 881. Sokak, No: 13</strong>) <strong>TAAM Club</strong> adıyla gastro-market, restoran ve cafe &amp; bakery konseptlerini bir araya getiren mekanını açtı.
              </p>
              <p>
                Menüde uzun fermantasyonlu artizan pizzalar, smash burgerler, çevirme ve 24 saat marinasyonlu çıtır tavuk çeşitleri, zengin kahvaltı tabakları ve el yapımı tatlılar yer alıyor.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link to="/menu" className="btn-taam btn-taam-primary text-xs px-4 py-2.5">
                  Menüyü İncele
                </Link>
                <a
                  href={BRAND_ENTITY.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-taam btn-taam-outline text-xs px-4 py-2.5 inline-flex items-center gap-1.5"
                >
                  <MapPin size={14} /> Haritada Aç
                </a>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
              <div className="flex items-center gap-3 text-taam-blue">
                <BookOpen size={22} />
                <h2 className="font-display text-2xl text-taam-charcoal">
                  İlk Romanı: &ldquo;Bal Kabaklı Cheesecake&rdquo;
                </h2>
              </div>
              <p>
                Yemek kitaplarının dışında kurgu edebiyata da adım atan Güzide Mertcan, <strong>Ephesus Yayınları</strong> etiketiyle <strong>&ldquo;Bal Kabaklı Cheesecake&rdquo;</strong> adlı aşk ve dram türündeki ilk romanını yayımladı. Hikayesi Fransa&apos;ya uzanan bu eserle yazarlık kariyerine başladı.
              </p>
              <div className="flex items-center gap-3 text-taam-blue pt-2">
                <Video size={20} />
                <h3 className="font-display text-xl text-taam-charcoal">Dijital İçerikler</h3>
              </div>
              <p>
                <a
                  href={FOUNDER_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-taam-blue font-semibold hover:underline"
                >
                  Instagram
                </a>{' '}
                ve{' '}
                <a
                  href={FOUNDER_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-taam-blue font-semibold hover:underline"
                >
                  Güzide Mertcan YouTube kanalı
                </a>{' '}
                üzerinden dünya mutfağı tarifleri, pratik yemekler, aile yaşamı ve sohbet formatında videolar üretmeye devam ediyor.
              </p>
            </section>
          </div>

          {/* Aile Hayatı */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-3 font-accent text-sm text-taam-gray leading-relaxed">
            <div className="flex items-center gap-3 text-taam-blue">
              <Heart size={22} />
              <h2 className="font-display text-2xl text-taam-charcoal">Aile Hayatı</h2>
            </div>
            <p>
              Güzide Mertcan, teknoloji ve eğlence simülatörleri alanında faaliyet gösteren <strong>DOF Robotik</strong>&apos;in kurucusu ve yönetim kurulu başkanı iş insanı <strong>Mustafa Mertcan</strong> ile evlidir ve <strong>üç çocuk annesidir</strong>.
            </p>
          </section>

          {/* Resmi Hesaplar ve Basın Kaynakları (Backlink / Referans Bölümü) */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-3 text-taam-blue">
              <Newspaper size={22} />
              <h2 className="font-display text-2xl text-taam-charcoal">
                Resmi Hesaplar &amp; Basında Güzide Mertcan
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PRESS_AND_SOCIAL_SOURCES.map((item) => (
                <a
                  key={item.url}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-4 rounded-xl border border-taam-tile hover:border-taam-blue/40 hover:bg-taam-off-white transition-colors flex items-start justify-between gap-3 group"
                >
                  <div>
                    <span className="inline-block text-[11px] font-accent font-semibold uppercase tracking-wider text-taam-blue bg-taam-blue/10 px-2 py-0.5 rounded mb-1.5">
                      {item.category}
                    </span>
                    <div className="font-accent font-semibold text-sm text-taam-charcoal group-hover:text-taam-blue transition-colors">
                      {item.label}
                    </div>
                    <p className="font-accent text-xs text-taam-gray mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                  <ExternalLink size={15} className="text-taam-light-gray group-hover:text-taam-blue flex-shrink-0 mt-1" />
                </a>
              ))}
            </div>
          </section>

          {/* SSS */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-taam-charcoal">Sık Sorulan Sorular</h2>
            <div className="divide-y divide-taam-tile">
              {faq.map((item) => (
                <div key={item.q} className="py-4 first:pt-0 last:pb-0">
                  <h3 className="font-accent font-semibold text-taam-charcoal text-sm sm:text-base mb-1.5">
                    {item.q}
                  </h3>
                  <p className="font-accent text-taam-gray text-sm leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          <FounderInternalLinks />
        </div>
      </article>
    </>
  );
}

// ─── 2. /guzide-mertcan-kimdir ───────────────────────────────────────────────
export function FounderBiographyPage() {
  const pageUrl = `${SITE_CANONICAL_ORIGIN}/guzide-mertcan-kimdir`;
  const ogImage = `${SITE_CANONICAL_ORIGIN}/images/founder/guzide-mertcan-3.jpg`;

  const faq = [
    {
      q: 'Güzide Mertcan kimdir, kaç yaşında ve aslen nereli?',
      a: 'Güzide Mertcan, 2 Nisan 1988 İzmir doğumludur. Manisa Celal Bayar Üniversitesi Peyzaj Bölümü mezunudur. MasterChef Türkiye 2019 yarışmasıyla tanınmış; bugün TAAM Club restoranının kurucusu, dijital içerik üreticisi ve yazar olarak çalışmalarını sürdürmektedir.',
    },
    {
      q: 'Güzide Mertcan MasterChef’te kaçıncı oldu?',
      a: 'Güzide Mertcan, Cemre Uyanık’ın şampiyon olduğu TV8 MasterChef Türkiye 2019 sezonunu üçüncü (3.) sırada tamamladı. 2023 yılında MasterChef All Star sezonunda da yer aldı.',
    },
    {
      q: 'Güzide Mertcan’ın restoranı nerede ve adı ne?',
      a: 'Restoranının adı TAAM Club’dır. İstanbul Gaziosmanpaşa’da, TEM Cadde AVM / Mevlana Mahallesi, 881. Sokak, No: 13 adresinde her gün 10:00 – 22:00 saatleri arasında hizmet verir.',
    },
    {
      q: 'Güzide Mertcan’ın eşi kim ve kaç çocuğu var?',
      a: 'Güzide Mertcan, DOF Robotik’in kurucusu ve yönetim kurulu başkanı iş insanı Mustafa Mertcan ile evlidir ve üç çocuk annesidir.',
    },
    {
      q: 'Güzide Mertcan’ın kitabı nedir?',
      a: 'Ephesus Yayınları etiketiyle yayımlanan, hikayesi Fransa’ya uzanan aşk ve dram türündeki ilk romanı "Bal Kabaklı Cheesecake"tir.',
    },
    {
      q: 'Güzide Mertcan’ın Instagram ve YouTube hesapları neler?',
      a: 'Resmi Instagram hesabı @guzidemertcan, resmi YouTube kanalı ise @Guzide_Mertcan’dır. Restoranın resmi Instagram hesabı @taamclub’dır.',
    },
  ];

  const schemas = [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'Güzide Mertcan Kimdir? Biyografi, MasterChef 2019, Kitabı ve TAAM Club',
      about: { '@id': `${SITE_CANONICAL_ORIGIN}/kurucu-hakkinda#person` },
      inLanguage: 'tr-TR',
    },
    FounderPersonJsonLd(pageUrl),
    FounderBookJsonLd(),
    {
      '@type': 'FAQPage',
      '@id': `${pageUrl}#faq`,
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: { '@type': 'Answer', text: item.a },
      })),
    },
  ];

  return (
    <>
      <SEOHead
        title="Güzide Mertcan Kimdir? Yaşı, MasterChef 2019 & TAAM Club"
        description="Güzide Mertcan kimdir, kaç yaşında, nereli, eşi kim ve restoranı nerede? MasterChef 2019 3.'lüğü, Bal Kabaklı Cheesecake romanı ve TAAM Club rehberi."
        canonicalPath="/guzide-mertcan-kimdir"
        ogType="article"
        ogImage={ogImage}
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'Kurucu Hakkında', item: '/kurucu-hakkinda' },
          { name: 'Güzide Mertcan Kimdir?', item: '/guzide-mertcan-kimdir' },
        ]}
        schema={schemas}
      />

      <section className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-4xl">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — Biyografi &amp; Sık Sorulan Sorular
          </span>
          <h1 className="text-display-md text-white leading-none">
            Güzide Mertcan Kimdir?
          </h1>
          <p className="font-accent text-white/85 text-sm sm:text-base mt-4 leading-relaxed max-w-2xl">
            <strong>Kısa yanıt:</strong> 2 Nisan 1988 İzmir doğumlu Güzide Mertcan; MasterChef Türkiye 2019 3.&apos;sü, MasterChef All Star (2023) yarışmacısı, İstanbul Gaziosmanpaşa&apos;daki <strong>TAAM Club</strong> restoranının kurucusu, dijital içerik üreticisi ve <em>&ldquo;Bal Kabaklı Cheesecake&rdquo;</em> romanının yazarıdır.
          </p>
        </div>
      </section>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-4xl space-y-6">
          {/* Hızlı Bilgi Kartı */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8">
            <div className="flex items-center gap-3 text-taam-blue mb-4">
              <ChefHat size={22} />
              <h2 className="font-display text-2xl text-taam-charcoal">Kısa Bilgi Tablosu</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-accent text-sm">
                <tbody className="divide-y divide-taam-tile text-taam-gray">
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal w-1/3">Doğum Tarihi ve Yeri</th>
                    <td className="py-3">2 Nisan 1988, İzmir</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Eğitim</th>
                    <td className="py-3">Manisa Celal Bayar Üniversitesi — Peyzaj Bölümü</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">MasterChef Derecesi</th>
                    <td className="py-3">MasterChef Türkiye 2019 (3.&apos;lük) &amp; MasterChef All Star (2023)</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Restoranı</th>
                    <td className="py-3">
                      <Link to="/" className="text-taam-blue font-semibold hover:underline">
                        TAAM Club
                      </Link>{' '}
                      — TEM Cadde AVM / Mevlana Mah., 881. Sk. No:13, Gaziosmanpaşa / İstanbul
                    </td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">İlk Romanı</th>
                    <td className="py-3">&ldquo;Bal Kabaklı Cheesecake&rdquo; (Ephesus Yayınları)</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Aile</th>
                    <td className="py-3">Mustafa Mertcan (DOF Robotik kurucusu) ile evli, 3 çocuk annesi</td>
                  </tr>
                  <tr>
                    <th className="py-3 font-semibold text-taam-charcoal">Resmi Kanallar</th>
                    <td className="py-3 flex flex-wrap gap-3">
                      <a href={FOUNDER_LINKS.instagram} target="_blank" rel="noopener noreferrer" className="text-taam-blue font-semibold hover:underline">
                        Instagram
                      </a>
                      <span>·</span>
                      <a href={FOUNDER_LINKS.youtube} target="_blank" rel="noopener noreferrer" className="text-taam-blue font-semibold hover:underline">
                        YouTube
                      </a>
                      <span>·</span>
                      <a href={FOUNDER_LINKS.eksisozluk} target="_blank" rel="noopener noreferrer" className="text-taam-blue font-semibold hover:underline">
                        Ekşi Sözlük
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Kronolojik Özet */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4 font-accent text-sm text-taam-gray leading-relaxed">
            <h2 className="font-display text-2xl text-taam-charcoal">Kariyer Yolculuğu</h2>
            <ul className="space-y-3 list-disc pl-5">
              <li>
                <strong className="text-taam-charcoal">Üniversite &amp; İş Hayatı:</strong> Manisa Celal Bayar Üniversitesi Peyzaj Bölümü mezuniyeti sonrası İstanbul&apos;da ablasıyla tekstil girişimi kurdu ve uzman estetisyenlik eğitimi aldı.
              </li>
              <li>
                <strong className="text-taam-charcoal">MasterChef Türkiye 2019:</strong> Yarışmayı 3. sırada tamamlayarak geniş kitlelerce tanındı; 2023&apos;te MasterChef All Star&apos;da yeniden yarıştı.
              </li>
              <li>
                <strong className="text-taam-charcoal">TAAM Club:</strong> Gaziosmanpaşa&apos;da gastro-market, restoran ve cafe &amp; bakery konseptli TAAM Club&apos;ı kurdu.
              </li>
              <li>
                <strong className="text-taam-charcoal">Edebiyat &amp; Medya:</strong> Ephesus Yayınları&apos;ndan çıkan &ldquo;Bal Kabaklı Cheesecake&rdquo; romanıyla yazarlığa adım attı; YouTube ve Instagram&apos;da yemek ve yaşam içerikleri üretiyor.
              </li>
            </ul>
            <div className="pt-2">
              <Link to="/kurucu-hakkinda" className="btn-taam btn-taam-primary text-xs sm:text-sm px-5 py-3 inline-flex items-center gap-2">
                Kurucu Hakkında Tam Sayfaya Git <ArrowRight size={15} />
              </Link>
            </div>
          </section>

          {/* SSS */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-2xl text-taam-charcoal">
              Güzide Mertcan Hakkında Sık Sorulan Sorular
            </h2>
            <div className="divide-y divide-taam-tile">
              {faq.map((item) => (
                <div key={item.q} className="py-4 first:pt-0 last:pb-0">
                  <h3 className="font-accent font-semibold text-taam-charcoal text-sm sm:text-base mb-1.5">
                    {item.q}
                  </h3>
                  <p className="font-accent text-taam-gray text-sm leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Kaynak Linkleri */}
          <section className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-3">
            <h2 className="font-display text-xl text-taam-charcoal">Kaynaklar ve Basın Bağlantıları</h2>
            <div className="flex flex-wrap gap-2.5 font-accent text-xs">
              {PRESS_AND_SOCIAL_SOURCES.map((src) => (
                <a
                  key={src.url}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-taam-off-white border border-taam-tile text-taam-charcoal hover:border-taam-blue hover:text-taam-blue transition-colors"
                >
                  {src.label} <ExternalLink size={12} />
                </a>
              ))}
            </div>
          </section>

          <FounderInternalLinks />
        </div>
      </article>
    </>
  );
}

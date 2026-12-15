import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChefHat,
  Handshake,
  Mail,
  Send,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { TaamMotifs } from '@/components/ui/Logo';

export default function FranchisePage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/franchise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          phone,
          email,
          city,
          district,
          website,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Başvuru gönderilirken bir hata oluştu. Lütfen tekrar deneyin.');
        return;
      }
      setSubmitted(true);
      setFirstName('');
      setLastName('');
      setPhone('');
      setEmail('');
      setCity('');
      setDistrict('');
    } catch {
      setError('Bağlantı hatası oluştu. Lütfen tekrar deneyin veya info@taamclub.com adresine yazın.');
    } finally {
      setSubmitting(false);
    }
  }

  const pillars = [
    {
      icon: <ChefHat size={22} className="text-taam-red" />,
      title: 'Güçlü Marka & Şef Disiplini',
      desc: 'MasterChef Türkiye 2019 3.’sü Güzide Mertcan’ın liderliğinde, lokanta ve yemek sektöründe yüksek bilinirliğe sahip modern fast-casual konsept.',
    },
    {
      icon: <TrendingUp size={22} className="text-taam-red" />,
      title: 'Yüksek Talep Gören Zengin Menü',
      desc: 'Smash burger, çıtır & çevirme tavuk, taş fırın pizza, panuozzo ve kahvaltı tabaklarıyla günün her saatine yayılan güçlü satış dengesi.',
    },
    {
      icon: <Handshake size={22} className="text-taam-red" />,
      title: 'Uçtan Uca İş Birliği & Eğitim',
      desc: 'Lokasyon analizinden mimari projeye, mutfak standartlarından ekip eğitimine ve dijital pazarlamaya kadar tüm süreçte yanınızdayız.',
    },
    {
      icon: <ShieldCheck size={22} className="text-taam-red" />,
      title: 'Sürdürülebilir Tedarik & Operasyon',
      desc: 'Merkezi reçete standartları, güvenilir tedarik zinciri ve Yemeksepeti / Trendyol Yemek entegrasyonuyla ölçeklenebilir işletme modeli.',
    },
  ];

  const faqs = [
    {
      q: 'TAAM Club franchise yatırım ve bayilik şartları nelerdir?',
      a: 'Yatırım ve franchise koşulları ön değerlendirme sonrası paylaşılmaktadır. Kısa başvuru formunu doldurmanızın ardından iş geliştirme ekibimiz sizinle iletişime geçer.',
    },
    {
      q: 'Lokanta veya yemek sektörü tecrübem olmadan başvurabilir miyim?',
      a: 'Evet. Gıda ve lokanta işletmeciliği tecrübesi avantaj sağlamakla birlikte, tüm şubelerimize kapsamlı mutfak, servis ve operasyon eğitimi verilmektedir.',
    },
    {
      q: 'Hangi şehirler için franchise ve iş birliği başvurusu alınıyor?',
      a: 'Başta İstanbul olmak üzere Türkiye’nin tüm şehirlerinden ve uygun lokasyonlardan franchise ve iş birliği başvuruları değerlendirilmektedir.',
    },
    {
      q: 'Başvuru sonrası süreç nasıl işliyor?',
      a: 'Başvurunuz info@taamclub.com üzerinden franchise ekibimize ulaşır. Ön değerlendirme sonrası telefonla görüşme planlanır, ardından lokasyon ve iş birliği detayları paylaşılır.',
    },
  ];

  const franchiseSchema = [
    {
      '@type': 'WebPage',
      '@id': 'https://www.taamclub.com/franchise#webpage',
      url: 'https://www.taamclub.com/franchise',
      name: 'TAAM Club Franchise Başvurusu | Yemek Sektörü & Lokanta İş Birliği',
      description:
        'TAAM Club (Taam by Güzide Mertcan) franchise başvurusu. Yemek sektörü ve lokanta yatırımcıları için kârlı iş birliği fırsatı.',
      mainEntity: { '@id': 'https://www.taamclub.com/#organization' },
    },
    {
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  return (
    <>
      <SEOHead
        title="TAAM Club Franchise Başvurusu | Lokanta & Yemek Sektörü İş Birliği"
        description="TAAM Club (Taam by Güzide Mertcan) franchise başvurusu. Yemek sektörü ve lokanta yatırımcıları için hızlı ön başvuru formu. Yatırım koşulları ön değerlendirme sonrası paylaşılır."
        canonicalPath="/franchise"
        ogImage="https://www.taamclub.com/images/og-franchise.jpg"
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'Franchise Başvurusu', item: '/franchise' },
        ]}
        schema={franchiseSchema}
      />

      {/* Hero */}
      <div className="bg-taam-blue pt-20 pb-14 md:pt-28 md:pb-20 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
          aria-hidden="true"
        />
        <div className="container-taam relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-7">
              <motion.span
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center gap-2 font-accent text-white/60 text-xs uppercase tracking-widest mb-3"
              >
                <Building2 size={14} className="text-taam-red" />
                Franchise & İş Birliği — TAAM Club
              </motion.span>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7 }}
                className="text-display-md text-white leading-tight"
              >
                Yemek Sektöründe Güçlü Bir İş Birliği: TAAM Club Franchise
              </motion.h1>
              <div className="mt-4">
                <TaamMotifs className="text-white/60" />
              </div>
              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.7 }}
                className="font-accent text-white/75 text-base md:text-lg leading-relaxed mt-5 max-w-2xl"
              >
                MasterChef Güzide Mertcan’ın vizyonuyla büyüyen <strong>TAAM Club</strong>, modern lokanta ve restoran işletmeciliğinde kârlı, standartlaştırılmış ve yüksek müşteri sadakatine sahip franchise modeliyle şehrinizde yerini alıyor.
              </motion.p>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="lg:col-span-5"
            >
              <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl max-w-sm mx-auto lg:ml-auto lg:mr-0 aspect-[4/5]">
                <img
                  src="/images/franchise-hero.webp"
                  alt="Güzide Mertcan ve Mustafa Mertcan — TAAM Club Franchise & İş Birliği"
                  className="w-full h-full object-cover object-top"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-taam-blue-dark/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="font-display text-white text-xl leading-none">TAAM CLUB</div>
                  <div className="font-accent text-white/75 text-xs mt-1">by Güzide Mertcan</div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Main Content: Short Autofill Form + Value Props */}
      <div className="bg-taam-off-white section-padding">
        <div className="container-taam">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Fast Autofill Application Form */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 shadow-xs">
                <div className="mb-6">
                  <span className="font-accent text-taam-red text-xs font-semibold uppercase tracking-widest">
                    30 Saniyede Ön Başvuru
                  </span>
                  <h2 className="font-display text-taam-charcoal text-2xl sm:text-3xl leading-tight mt-1">
                    Franchise Başvuru Formu
                  </h2>
                  <p className="font-accent text-taam-gray text-sm mt-2 leading-relaxed">
                    Yatırım ve franchise koşulları ön değerlendirme sonrası paylaşılmaktadır.
                  </p>
                </div>

                {submitted ? (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                    <CheckCircle2 size={40} className="text-emerald-600 mx-auto" />
                    <h3 className="font-display text-taam-charcoal text-2xl">
                      Başvurunuz Alındı!
                    </h3>
                    <p className="font-accent text-taam-gray text-sm leading-relaxed">
                      Franchise ve iş birliği talebiniz ekibimize ulaştı. Ön değerlendirme sonrası sizinle en kısa sürede iletişime geçeceğiz.
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="btn-taam btn-taam-outline text-xs px-5 py-2.5 mt-2"
                    >
                      Yeni Başvuru Gönder
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
                    {/* Honeypot field */}
                    <input
                      type="text"
                      name="website"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      tabIndex={-1}
                      autoComplete="off"
                      className="hidden"
                      aria-hidden="true"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="fr-first-name" className="block font-accent text-xs font-semibold text-taam-charcoal mb-1.5">
                          Ad *
                        </label>
                        <input
                          id="fr-first-name"
                          name="given-name"
                          type="text"
                          required
                          autoComplete="given-name"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Adınız"
                          className="w-full rounded-xl border border-taam-tile bg-taam-off-white/40 px-4 py-3 font-accent text-sm text-taam-charcoal focus:outline-none focus:border-taam-blue focus:bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="fr-last-name" className="block font-accent text-xs font-semibold text-taam-charcoal mb-1.5">
                          Soyad *
                        </label>
                        <input
                          id="fr-last-name"
                          name="family-name"
                          type="text"
                          required
                          autoComplete="family-name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Soyadınız"
                          className="w-full rounded-xl border border-taam-tile bg-taam-off-white/40 px-4 py-3 font-accent text-sm text-taam-charcoal focus:outline-none focus:border-taam-blue focus:bg-white transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="fr-phone" className="block font-accent text-xs font-semibold text-taam-charcoal mb-1.5">
                          Telefon Numarası *
                        </label>
                        <input
                          id="fr-phone"
                          name="tel"
                          type="tel"
                          inputMode="tel"
                          required
                          autoComplete="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="05XX XXX XX XX"
                          className="w-full rounded-xl border border-taam-tile bg-taam-off-white/40 px-4 py-3 font-accent text-sm text-taam-charcoal focus:outline-none focus:border-taam-blue focus:bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="fr-email" className="block font-accent text-xs font-semibold text-taam-charcoal mb-1.5">
                          E-posta <span className="text-taam-gray font-normal">(Onay maili için)</span>
                        </label>
                        <input
                          id="fr-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="ornek@mail.com"
                          className="w-full rounded-xl border border-taam-tile bg-taam-off-white/40 px-4 py-3 font-accent text-sm text-taam-charcoal focus:outline-none focus:border-taam-blue focus:bg-white transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="fr-city" className="block font-accent text-xs font-semibold text-taam-charcoal mb-1.5">
                          Şehir *
                        </label>
                        <input
                          id="fr-city"
                          name="address-level1"
                          type="text"
                          required
                          autoComplete="address-level1"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Örn. İstanbul"
                          className="w-full rounded-xl border border-taam-tile bg-taam-off-white/40 px-4 py-3 font-accent text-sm text-taam-charcoal focus:outline-none focus:border-taam-blue focus:bg-white transition-colors"
                        />
                      </div>
                      <div>
                        <label htmlFor="fr-district" className="block font-accent text-xs font-semibold text-taam-charcoal mb-1.5">
                          İlçe *
                        </label>
                        <input
                          id="fr-district"
                          name="address-level2"
                          type="text"
                          required
                          autoComplete="address-level2"
                          value={district}
                          onChange={(e) => setDistrict(e.target.value)}
                          placeholder="Örn. Gaziosmanpaşa"
                          className="w-full rounded-xl border border-taam-tile bg-taam-off-white/40 px-4 py-3 font-accent text-sm text-taam-charcoal focus:outline-none focus:border-taam-blue focus:bg-white transition-colors"
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-accent text-red-700">
                        {error}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full btn-taam btn-taam-red py-3.5 text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <Send size={16} />
                      {submitting ? 'Gönderiliyor...' : 'Franchise Başvurusunu Gönder'}
                    </button>

                    <p className="font-accent text-[11px] text-taam-gray text-center leading-relaxed">
                      Başvurunuz doğrudan <strong>info@taamclub.com</strong> üzerinden TAAM Club iş geliştirme ekibine iletilir.
                    </p>
                  </form>
                )}
              </div>
            </div>

            {/* Right: Why TAAM Club Franchise */}
            <div className="lg:col-span-6 space-y-5">
              <div>
                <span className="font-accent text-taam-gray text-xs uppercase tracking-widest">
                  — Neden TAAM Club?
                </span>
                <h2 className="font-display text-taam-charcoal text-3xl leading-tight mt-1">
                  Lokanta & Yemek Sektöründe Fark Yaratan İş Birliği Modeli
                </h2>
                <p className="font-accent text-taam-gray text-sm leading-relaxed mt-3">
                  TAAM Club (Taam by Güzide Mertcan), klasik lokanta ve fast-food anlayışının ötesinde; açık mutfak şeffaflığı, %100 yerli et ve günlük taze üretim felsefesiyle yemek sektöründe hızla büyüyen bir gastronomi markasıdır.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {pillars.map((item) => (
                  <div key={item.title} className="bg-white rounded-2xl border border-taam-tile p-5">
                    <div className="w-10 h-10 rounded-xl bg-taam-off-white flex items-center justify-center mb-3">
                      {item.icon}
                    </div>
                    <h3 className="font-display text-taam-charcoal text-lg leading-snug mb-1.5">
                      {item.title}
                    </h3>
                    <p className="font-accent text-taam-gray text-xs leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Direct Contact Strip */}
              <div className="bg-taam-blue text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="font-accent text-white/60 text-xs uppercase tracking-widest">
                    Doğrudan İş Birliği İletişimi
                  </div>
                  <div className="font-display text-xl mt-1">
                    Sorularınız için bize ulaşın
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href="mailto:info@taamclub.com"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-taam-red hover:opacity-90 text-white font-accent text-xs font-semibold transition-opacity"
                  >
                    <Mail size={14} /> info@taamclub.com
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* GEO Structured Summary Table */}
          <div className="bg-white rounded-2xl border border-taam-tile p-6 md:p-8 mt-14 shadow-xs">
            <h2 className="font-display text-taam-charcoal text-2xl leading-none mb-2">
              TAAM Club Franchise & İş Birliği Özeti
            </h2>
            <p className="font-accent text-taam-gray text-sm mb-6">
              Yemek sektörü ve lokanta yatırımcıları için temel marka ve başvuru bilgileri.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-accent text-sm">
                <tbody className="divide-y divide-taam-tile">
                  <tr>
                    <th scope="row" className="py-3 font-semibold text-taam-charcoal w-1/3">Marka & Konsept</th>
                    <td className="py-3 text-taam-gray">TAAM Club (Taam by Güzide Mertcan) — Modern Restoran, Lokanta & Gastro-Market</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 font-semibold text-taam-charcoal">Ürün Grupları</th>
                    <td className="py-3 text-taam-gray">Smash Burger, Tavuk Burger, Çıtır & Çevirme Tavuk, Taş Fırın Pizza, Panuozzo, Kahvaltı, Salata Bar</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 font-semibold text-taam-charcoal">Yatırım Koşulları</th>
                    <td className="py-3 text-taam-gray">Yatırım ve franchise koşulları ön değerlendirme sonrası paylaşılmaktadır.</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 font-semibold text-taam-charcoal">Destek Kapsamı</th>
                    <td className="py-3 text-taam-gray">Lokasyon değerlendirmesi, mimari konsept, personel eğitimi, merkezi tedarik ve dijital pazarlama</td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 font-semibold text-taam-charcoal">Başvuru E-posta</th>
                    <td className="py-3 text-taam-gray">
                      <a href="mailto:info@taamclub.com" className="text-taam-blue underline">info@taamclub.com</a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ */}
          <div className="mt-12">
            <h2 className="font-display text-taam-charcoal text-2xl md:text-3xl mb-6">
              Franchise Hakkında Sıkça Sorulan Sorular
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {faqs.map((faq) => (
                <div key={faq.q} className="bg-white rounded-2xl border border-taam-tile p-6">
                  <h3 className="font-display text-taam-charcoal text-lg mb-2">{faq.q}</h3>
                  <p className="font-accent text-taam-gray text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom links */}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/menu" className="btn-taam btn-taam-primary text-xs px-5 py-3 inline-flex items-center gap-1.5">
              Menümüzü İnceleyin <ArrowRight size={14} />
            </Link>
            <Link to="/kurucu-hakkinda" className="btn-taam btn-taam-outline text-xs px-5 py-3 inline-flex items-center gap-1.5">
              Kurucu: Güzide Mertcan
            </Link>
            <Link to="/iletisim-ulasim" className="btn-taam btn-taam-outline text-xs px-5 py-3 inline-flex items-center gap-1.5">
              Merkez Şube (TEM Cadde AVM)
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

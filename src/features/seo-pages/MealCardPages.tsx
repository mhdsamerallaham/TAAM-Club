import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Phone,
  Smartphone,
  UtensilsCrossed,
} from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import NotFoundPage from '@/pages/NotFoundPage';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { BRAND_ENTITY } from '@/features/blog/posts';
import { RESERVATIONS_PUBLIC_ENABLED } from '@/features/reservation/config';
import {
  MEAL_CARDS_IMAGE,
  MEAL_CARD_BY_SLUG,
  MEAL_CARD_PAGES,
} from './mealCardsData';

export function MealCardsHubPage() {
  const { lang } = useLangStore();
  const isEn = lang === 'en';

  const title = isEn
    ? 'Accepted Meal Cards in Gaziosmanpasa | TAAM Club (Setcard, Multinet, Ticket, Metropol, Pluxee)'
    : 'Gaziosmanpaşa Yemek Kartı Geçen Restoran | Setcard, Multinet, Ticket, Metropol, Pluxee — TAAM Club';
  const description = isEn
    ? 'TAAM Club at TEM Cadde AVM, Gaziosmanpasa accepts Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo), TokenFlex, Visa & Mastercard daily 08:00–23:00.'
    : 'Gaziosmanpaşa TEM Cadde AVM TAAM Club’ta Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo) ve TokenFlex her gün 08:00–23:00 geçerlidir.';

  const faqs = isEn
    ? [
        {
          q: 'Which meal cards are accepted at TAAM Club Gaziosmanpasa?',
          a: 'Setcard, Multinet (MultiPay), Ticket Restaurant (Edenred / MyEdenred), MetropolCard (MetropolPay), Pluxee (formerly Sodexo), and TokenFlex are all accepted alongside Visa, Mastercard, and cash.',
        },
        {
          q: 'Can I pay with mobile QR meal card apps?',
          a: 'Yes, mobile QR and contactless payments via Setcard Mobil, MultiPay, MyEdenred, MetropolPay, and Pluxee Mobil are accepted at the counter.',
        },
      ]
    : [
        {
          q: 'TAAM Club Gaziosmanpaşa’da hangi yemek kartları geçiyor?',
          a: 'TAAM Club’ta Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (eski adıyla Sodexo) ve TokenFlex yemek kartlarının tamamı geçerlidir.',
        },
        {
          q: 'Yemek kartları hafta sonu ve kahvaltıda da kullanılabiliyor mu?',
          a: 'Evet, haftanın her günü 08:00 – 23:00 saatleri arasında kahvaltı, öğle yemeği, akşam yemeği ve tatlı menüsünde geçerlidir.',
        },
        {
          q: 'Mobil QR kod ile yemek kartı ödemesi yapılabiliyor mu?',
          a: 'Evet, Setcard Mobil, MultiPay, MyEdenred, MetropolPay ve Pluxee Mobil uygulamalarından QR kod ile temassız ödeme yapabilirsiniz.',
        },
      ];

  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  return (
    <>
      <SEOHead
        title={title}
        description={description}
        canonicalPath="/yemek-kartlari"
        ogImage={`https://www.taamclub.com${MEAL_CARDS_IMAGE}`}
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          {
            name: isEn ? 'Meal Cards' : 'Geçerli Yemek Kartları',
            item: toLocalizedPath('/yemek-kartlari', lang),
          },
        ]}
        schema={faqSchema}
      />

      {/* Hero */}
      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16">
        <div className="container-taam">
          <span className="inline-flex items-center gap-2 text-xs font-accent uppercase tracking-widest text-white/75 mb-4">
            <CreditCard size={14} />{' '}
            {isEn ? 'TEM Cadde AVM · Gaziosmanpasa' : 'TEM Cadde AVM · Gaziosmanpaşa'}
          </span>
          <h1 className="text-display-md text-white max-w-3xl leading-tight">
            {isEn
              ? 'Accepted Meal Cards at TAAM Club Gaziosmanpasa'
              : 'TAAM Club’ta Geçerli Yemek Kartları (Gaziosmanpaşa)'}
          </h1>
          <p className="font-accent text-white/80 text-base md:text-lg mt-4 max-w-2xl leading-relaxed">
            {isEn
              ? 'Use Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo), and TokenFlex daily from 08:00 to 23:00.'
              : 'Setcard, Multinet, Ticket Restaurant (Edenred), MetropolCard, Pluxee (Sodexo) ve TokenFlex yemek kartlarınızı TEM Cadde AVM’deki TAAM Club’ta her gün 08:00 – 23:00 arasında kullanabilirsiniz.'}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            {RESERVATIONS_PUBLIC_ENABLED && (
              <Link
                to={toLocalizedPath('/rezervasyon', lang)}
                className="btn-taam btn-taam-red text-xs px-5 py-2.5 inline-flex items-center gap-2"
              >
                <CalendarCheck size={14} /> {isEn ? 'Book a Table' : 'Online Rezervasyon'}
              </Link>
            )}
            <Link
              to={toLocalizedPath('/menu', lang)}
              className="btn-taam btn-taam-red text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <UtensilsCrossed size={14} /> {isEn ? 'Explore Menu' : 'Menüyü İncele'}
            </Link>
            <Link
              to={toLocalizedPath('/iletisim-ulasim', lang)}
              className="btn-taam btn-taam-outline-white text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <MapPin size={14} /> {isEn ? 'Location & Directions' : 'Adres & Yol Tarifi'}
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-taam-off-white py-12 md:py-16">
        <div className="container-taam space-y-12">
          {/* AEO Quick Comparison Table */}
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-taam-charcoal/10 shadow-sm">
            <h2 className="font-display text-xl md:text-2xl text-taam-charcoal mb-4">
              {isEn
                ? 'Quick Guide: Accepted Meal Cards at TAAM Club (Gaziosmanpasa)'
                : 'Hızlı Özet: Gaziosmanpaşa TAAM Club’ta Geçerli Yemek Kartları'}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-accent text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-taam-charcoal/10 text-taam-charcoal/60 uppercase text-[11px] tracking-wider">
                    <th className="py-2.5 pr-4">{isEn ? 'Meal Card' : 'Yemek Kartı'}</th>
                    <th className="py-2.5 pr-4">{isEn ? 'Physical & Mobile QR' : 'Fiziksel Kart & Mobil QR'}</th>
                    <th className="py-2.5 pr-4">{isEn ? 'Hours' : 'Geçerli Saatler'}</th>
                    <th className="py-2.5">{isEn ? 'Details' : 'Detay'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-taam-charcoal/10">
                  {MEAL_CARD_PAGES.map((card) => (
                    <tr key={card.slug}>
                      <td className="py-3 pr-4 font-bold text-taam-charcoal">{card.brandName}</td>
                      <td className="py-3 pr-4 text-taam-charcoal/80">{card.appName}</td>
                      <td className="py-3 pr-4 text-emerald-700 font-semibold">
                        {isEn ? 'Daily 08:00 – 23:00' : 'Her Gün 08:00 – 23:00'}
                      </td>
                      <td className="py-3">
                        <Link
                          to={toLocalizedPath(`/yemek-kartlari/${card.slug}`, lang)}
                          className="text-taam-blue font-semibold hover:text-taam-red underline"
                        >
                          {isEn ? 'View Guide' : 'Rehber →'}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Visual + Quick Info */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white rounded-3xl p-6 md:p-8 border border-taam-charcoal/10 shadow-sm">
            <div className="lg:col-span-5">
              <img
                src={MEAL_CARDS_IMAGE}
                alt={
                  isEn
                    ? 'Meal cards accepted at TAAM Club: Setcard, Multinet, Sodexo Pluxee, Ticket Restaurant, MetropolCard, TokenFlex, Visa, Mastercard'
                    : 'TAAM Club Gaziosmanpaşa geçerli yemek kartları: Setcard, Multinet, Sodexo Pluxee, Ticket Restaurant, MetropolCard, TokenFlex, Visa, Mastercard'
                }
                className="w-full max-w-md mx-auto rounded-2xl border border-taam-charcoal/10 shadow-sm"
                loading="eager"
              />
            </div>
            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-display text-2xl md:text-3xl text-taam-charcoal">
                {isEn
                  ? 'All Major Meal Cards & Mobile QR Accepted'
                  : 'Tüm Yemek Kartları ve Mobil QR Ödemeler Geçerlidir'}
              </h2>
              <p className="font-accent text-taam-charcoal/80 leading-relaxed">
                {isEn
                  ? 'Whether you are stopping by for breakfast from 08:00, a quick weekday lunch break, or a weekend family dinner, you can pay with your physical meal card or mobile app QR code—and split any remaining balance with credit/debit card or cash.'
                  : 'Sabah 08:00 kahvaltısından hafta içi öğle molasına, iş çıkışı buluşmalardan hafta sonu aile sofralarına kadar tüm menümüzde fiziksel yemek kartınızla veya mobil QR uygulamalarıyla hızlıca ödeme yapabilirsiniz.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 font-accent text-sm text-taam-charcoal/85">
                <div className="flex items-start gap-2.5 bg-taam-off-white p-3.5 rounded-xl">
                  <Clock size={18} className="text-taam-blue shrink-0 mt-0.5" />
                  <span>
                    <strong>{isEn ? 'Hours:' : 'Çalışma Saatleri:'}</strong>{' '}
                    {isEn ? 'Daily 08:00 – 23:00' : 'Her gün 08:00 – 23:00'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 bg-taam-off-white p-3.5 rounded-xl">
                  <MapPin size={18} className="text-taam-red shrink-0 mt-0.5" />
                  <span>{BRAND_ENTITY.addressFull} (TEM Cadde AVM)</span>
                </div>
              </div>
            </div>
          </div>

          {/* 5 Card Guides Grid */}
          <div>
            <h2 className="font-display text-2xl md:text-3xl text-taam-charcoal mb-6">
              {isEn ? 'Detailed Guide by Meal Card' : 'Yemek Kartına Göre Gaziosmanpaşa Rehberleri'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {MEAL_CARD_PAGES.map((card) => (
                <Link
                  key={card.slug}
                  to={toLocalizedPath(`/yemek-kartlari/${card.slug}`, lang)}
                  className="group bg-white rounded-2xl p-6 border border-taam-charcoal/10 hover:border-taam-blue/40 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-accent font-bold uppercase tracking-wider px-3 py-1 rounded-full text-white"
                        style={{ backgroundColor: card.badgeColor }}
                      >
                        <CreditCard size={12} /> {card.brandName}
                      </span>
                      <span className="text-xs font-accent text-emerald-700 font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 size={13} /> {isEn ? 'Accepted' : 'Geçerli'}
                      </span>
                    </div>
                    <h3 className="font-display text-xl text-taam-charcoal group-hover:text-taam-blue transition-colors">
                      {isEn ? card.h1En : card.h1Tr}
                    </h3>
                    <p className="font-accent text-sm text-taam-gray mt-2 line-clamp-3">
                      {isEn ? card.directAnswerEn : card.directAnswerTr}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-taam-charcoal/10 flex items-center justify-between text-xs font-accent font-semibold text-taam-blue">
                    <span className="inline-flex items-center gap-1.5 text-taam-charcoal/70">
                      <Smartphone size={13} /> {card.appName}
                    </span>
                    <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      {isEn ? 'Details' : 'Detaylar'} <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-taam-charcoal/10">
            <h2 className="font-display text-2xl text-taam-charcoal mb-5">
              {isEn ? 'Frequently Asked Questions' : 'Sıkça Sorulan Sorular'}
            </h2>
            <div className="space-y-4">
              {faqs.map((f) => (
                <div key={f.q} className="border-b border-taam-charcoal/10 pb-4 last:border-b-0 last:pb-0">
                  <h3 className="font-accent font-bold text-taam-charcoal text-base">{f.q}</h3>
                  <p className="font-accent text-sm text-taam-charcoal/80 mt-1.5 leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function MealCardDetailPage() {
  const { cardSlug } = useParams<{ cardSlug: string }>();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const card = cardSlug ? MEAL_CARD_BY_SLUG.get(cardSlug) : undefined;

  if (!card) {
    return <NotFoundPage />;
  }

  const title = isEn ? card.titleEn : card.titleTr;
  const description = isEn ? card.descriptionEn : card.descriptionTr;
  const h1 = isEn ? card.h1En : card.h1Tr;
  const directAnswer = isEn ? card.directAnswerEn : card.directAnswerTr;
  const sections = isEn ? card.sectionsEn : card.sectionsTr;
  const faqs = isEn ? card.faqsEn : card.faqsTr;

  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };

  const otherCards = MEAL_CARD_PAGES.filter((c) => c.slug !== card.slug);

  return (
    <>
      <SEOHead
        title={title}
        description={description}
        canonicalPath={`/yemek-kartlari/${card.slug}`}
        ogImage={`https://www.taamclub.com${MEAL_CARDS_IMAGE}`}
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          {
            name: isEn ? 'Meal Cards' : 'Yemek Kartları',
            item: toLocalizedPath('/yemek-kartlari', lang),
          },
          { name: card.brandName, item: toLocalizedPath(`/yemek-kartlari/${card.slug}`, lang) },
        ]}
        schema={faqSchema}
      />

      {/* Hero */}
      <div className="bg-taam-blue pt-24 pb-12 md:pt-32 md:pb-16">
        <div className="container-taam">
          <Link
            to={toLocalizedPath('/yemek-kartlari', lang)}
            className="inline-flex items-center gap-2 text-white/75 hover:text-white font-accent text-xs uppercase tracking-widest mb-5 transition-colors"
          >
            <ArrowLeft size={14} /> {isEn ? 'All Accepted Meal Cards' : 'Tüm Geçerli Yemek Kartları'}
          </Link>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span
              className="inline-flex items-center gap-1.5 text-xs font-accent font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-white text-taam-blue"
            >
              <CreditCard size={13} /> {card.brandName}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-accent font-semibold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
              <CheckCircle2 size={13} /> {isEn ? 'Accepted Daily 08:00–23:00' : 'Her Gün 08:00–23:00 Geçerli'}
            </span>
          </div>
          <h1 className="text-display-md text-white max-w-3xl leading-tight">{h1}</h1>
          <p className="font-accent text-white/85 text-base md:text-lg mt-4 max-w-2xl leading-relaxed">
            {directAnswer}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            {RESERVATIONS_PUBLIC_ENABLED && (
              <Link
                to={toLocalizedPath('/rezervasyon', lang)}
                className="btn-taam btn-taam-red text-xs px-5 py-2.5 inline-flex items-center gap-2"
              >
                <CalendarCheck size={14} /> {isEn ? 'Reserve a Table' : 'Masa Rezervasyonu Yap'}
              </Link>
            )}
            <Link
              to={toLocalizedPath('/menu', lang)}
              className="btn-taam btn-taam-red text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <UtensilsCrossed size={14} /> {isEn ? 'Explore Menu' : 'Menüyü İncele'}
            </Link>
            <a
              href={BRAND_ENTITY.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-taam btn-taam-outline-white text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <MapPin size={14} /> {isEn ? 'Google Maps Directions' : 'Yol Tarifi Al'}
            </a>
            <a
              href="tel:+905393891537"
              className="btn-taam btn-taam-outline-white text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <Phone size={14} /> 0539 389 15 37
            </a>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="bg-taam-off-white py-12 md:py-16">
        <div className="container-taam">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Article Content */}
            <div className="lg:col-span-8 space-y-6">
              {sections.map((sec) => (
                <section
                  key={sec.heading}
                  className="bg-white rounded-2xl p-6 md:p-8 border border-taam-charcoal/10 space-y-3"
                >
                  <h2 className="font-display text-2xl text-taam-charcoal">{sec.heading}</h2>
                  {sec.paragraphs.map((para) => (
                    <p key={para.slice(0, 40)} className="font-accent text-taam-charcoal/85 leading-relaxed">
                      {para}
                    </p>
                  ))}
                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="space-y-2 pt-2">
                      {sec.bullets.map((b) => (
                        <li
                          key={b.slice(0, 40)}
                          className="flex items-start gap-2.5 font-accent text-sm text-taam-charcoal/85"
                        >
                          <CheckCircle2 size={16} className="text-taam-blue shrink-0 mt-0.5" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              {/* FAQs */}
              <section className="bg-white rounded-2xl p-6 md:p-8 border border-taam-charcoal/10">
                <h2 className="font-display text-2xl text-taam-charcoal mb-5">
                  {isEn ? `${card.brandName} FAQs` : `${card.brandName} Hakkında Sıkça Sorulan Sorular`}
                </h2>
                <div className="space-y-4">
                  {faqs.map((f) => (
                    <div key={f.q} className="border-b border-taam-charcoal/10 pb-4 last:border-b-0 last:pb-0">
                      <h3 className="font-accent font-bold text-taam-charcoal text-base">{f.q}</h3>
                      <p className="font-accent text-sm text-taam-charcoal/80 mt-1.5 leading-relaxed">{f.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Sidebar */}
            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-white rounded-2xl p-5 border border-taam-charcoal/10">
                <img
                  src={MEAL_CARDS_IMAGE}
                  alt={`${card.brandName} — TAAM Club Gaziosmanpaşa geçerli yemek kartları`}
                  className="w-full rounded-xl border border-taam-charcoal/10"
                  loading="lazy"
                />
                <div className="mt-4 space-y-2 font-accent text-sm text-taam-charcoal/85">
                  <p className="flex items-center gap-2">
                    <Smartphone size={15} className="text-taam-blue shrink-0" />
                    <span>
                      <strong>{isEn ? 'Mobile App:' : 'Mobil Ödeme:'}</strong> {card.appName}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock size={15} className="text-taam-blue shrink-0" />
                    <span>{isEn ? 'Open daily 08:00 – 23:00' : 'Her gün 08:00 – 23:00 açık'}</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin size={15} className="text-taam-red shrink-0 mt-1" />
                    <span>{BRAND_ENTITY.addressFull} (TEM Cadde AVM)</span>
                  </p>
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    to={toLocalizedPath('/menu', lang)}
                    className="btn-taam btn-taam-primary text-xs py-2.5 text-center"
                  >
                    {isEn ? 'View Full Menu & Prices' : 'Güncel Menü ve Fiyatlar'}
                  </Link>
                  {RESERVATIONS_PUBLIC_ENABLED ? (
                    <Link
                      to={toLocalizedPath('/rezervasyon', lang)}
                      className="btn-taam btn-taam-red text-xs py-2.5 text-center"
                    >
                      {isEn ? 'Book a Table Online' : 'Online Masa Ayırt'}
                    </Link>
                  ) : (
                    <Link
                      to={toLocalizedPath('/iletisim-ulasim', lang)}
                      className="btn-taam btn-taam-red text-xs py-2.5 text-center"
                    >
                      {isEn ? 'Location & Directions' : 'Adres & Yol Tarifi'}
                    </Link>
                  )}
                </div>
              </div>

              {/* Other Meal Cards */}
              <div className="bg-white rounded-2xl p-5 border border-taam-charcoal/10">
                <h3 className="font-display text-lg text-taam-charcoal mb-3">
                  {isEn ? 'Other Accepted Meal Cards' : 'Diğer Geçerli Yemek Kartları'}
                </h3>
                <div className="flex flex-col gap-2">
                  {otherCards.map((other) => (
                    <Link
                      key={other.slug}
                      to={toLocalizedPath(`/yemek-kartlari/${other.slug}`, lang)}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-taam-off-white hover:bg-taam-blue hover:text-white transition-colors font-accent text-sm font-semibold text-taam-charcoal"
                    >
                      <span>{other.brandName} Gaziosmanpaşa</span>
                      <ArrowRight size={14} />
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}

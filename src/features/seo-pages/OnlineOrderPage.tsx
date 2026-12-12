import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock, MapPin, Phone, ShoppingBag, Truck } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';

export const YEMEKSEPETI_URL = 'https://yemek.go.link/gM56E';
export const TRENDYOL_YEMEK_URL = 'https://tgoyemek.com/restoranlar/495028#smash-burger';

export default function OnlineOrderPage() {
  const orderSchema = {
    '@type': 'WebPage',
    '@id': 'https://www.taamclub.com/online-siparis#webpage',
    url: 'https://www.taamclub.com/online-siparis',
    name: 'TAAM Club Online Sipariş — Yemeksepeti & Trendyol Yemek',
    description:
      'TAAM Club (Taam by Güzide Mertcan) Yemeksepeti ve Trendyol Yemek online sipariş bağlantıları. Gaziosmanpaşa paket servis ve gel-al.',
    potentialAction: [
      {
        '@type': 'OrderAction',
        name: 'Yemeksepeti üzerinden TAAM Club siparişi ver',
        target: YEMEKSEPETI_URL,
      },
      {
        '@type': 'OrderAction',
        name: 'Trendyol Yemek üzerinden TAAM Club siparişi ver',
        target: TRENDYOL_YEMEK_URL,
      },
    ],
  };

  const platforms = [
    {
      name: 'Yemeksepeti',
      badge: 'Resmî Mağaza',
      desc: 'TAAM Club Smash Burger, Çıtır Tavuk, Çevirme Tavuk, Pizza, Panuozzo ve Kahvaltı menüsünü Yemeksepeti güvencesiyle hemen sipariş verin.',
      href: YEMEKSEPETI_URL,
      cta: 'Yemeksepeti’nden Sipariş Ver',
      accent: 'bg-[#FA0050] hover:bg-[#d90045] text-white',
      border: 'border-[#FA0050]/20',
    },
    {
      name: 'Trendyol Yemek',
      badge: 'Resmî Mağaza',
      desc: 'Taam by Güzide Mertcan ürünlerini Trendyol Go / Trendyol Yemek üzerinden hızlı teslimatla kapınıza getirtin.',
      href: TRENDYOL_YEMEK_URL,
      cta: 'Trendyol Yemek’ten Sipariş Ver',
      accent: 'bg-[#F27A1A] hover:bg-[#d96912] text-white',
      border: 'border-[#F27A1A]/20',
    },
  ];

  const popularCategories = [
    { label: 'Smash Burgerler', price: '530 TL’den başlayan', to: '/menu/smash-burger' },
    { label: 'Tavuk Burgerler', price: '510 TL’den başlayan', to: '/menu/tavuk-burger' },
    { label: 'Çıtır Tavuk & Kanat', price: '410 TL’den başlayan', to: '/menu/citir-tavuk' },
    { label: 'Çevirme Tavuk & Aile Kutusu', price: '420 TL – 980 TL', to: '/menu/cevirme-tavuk' },
    { label: 'Taş Fırın Pizzalar', price: '530 TL’den başlayan', to: '/menu/pizza' },
    { label: 'Panuozzo Çeşitleri', price: '640 TL – 940 TL', to: '/menu/panuozzo' },
  ];

  const faqs = [
    {
      q: 'TAAM Club hangi online yemek platformlarında var?',
      a: 'TAAM Club (Taam by Güzide Mertcan), Yemeksepeti ve Trendyol Yemek (TGO Yemek) üzerinden online paket servis siparişi kabul etmektedir.',
    },
    {
      q: 'Online sipariş ve paket servis saatleri nedir?',
      a: 'Restoranımız haftanın her günü 10:00 – 22:00 saatleri arasında açıktır. Platform yoğunluğuna bağlı olarak paket servis siparişleri çalışma saatlerimiz içinde alınır.',
    },
    {
      q: 'Gel-al (takeaway) siparişi verebilir miyim?',
      a: 'Evet, Gaziosmanpaşa TEM Cadde AVM şubemizden doğrudan gel-al yapabilir veya 0539 389 15 37 numarasından bilgi alabilirsiniz.',
    },
  ];

  return (
    <>
      <SEOHead
        title="TAAM Club Online Sipariş | Yemeksepeti & Trendyol Yemek"
        description="TAAM Club (Taam by Güzide Mertcan) online sipariş verin: Yemeksepeti ve Trendyol Yemek resmî mağaza linkleri, paket servis saatleri ve güncel menü."
        canonicalPath="/online-siparis"
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'Online Sipariş', item: '/online-siparis' },
        ]}
        schema={orderSchema}
      />

      {/* Hero */}
      <div className="bg-taam-blue pt-20 pb-14 md:pt-28 md:pb-18">
        <div className="container-taam">
          <div className="inline-flex items-center gap-2 text-white/70 font-accent text-xs uppercase tracking-widest mb-4">
            <Truck size={14} className="text-taam-red" /> Paket Servis & Gel-Al
          </div>
          <h1 className="text-display-md text-white leading-tight max-w-3xl">
            TAAM Club Online Sipariş
          </h1>
          <p className="font-accent text-white/75 text-base md:text-lg mt-4 max-w-2xl leading-relaxed">
            Taam by Güzide Mertcan lezzetlerini Yemeksepeti ve Trendyol Yemek üzerinden kapınıza sipariş edin ya da Gaziosmanpaşa TEM Cadde AVM şubemizden sıcak teslim alın.
          </p>
        </div>
      </div>

      {/* Platform Cards */}
      <div className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {platforms.map((p) => (
              <div
                key={p.name}
                className={`bg-white rounded-2xl border ${p.border} p-6 md:p-8 shadow-xs flex flex-col justify-between gap-6`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h2 className="font-display text-taam-charcoal text-2xl md:text-3xl">{p.name}</h2>
                    <span className="text-[11px] font-accent uppercase tracking-wider px-2.5 py-1 rounded-full bg-taam-off-white text-taam-gray border border-taam-tile">
                      {p.badge}
                    </span>
                  </div>
                  <p className="font-accent text-taam-gray text-sm leading-relaxed">{p.desc}</p>
                </div>

                <a
                  href={p.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-4 font-accent font-semibold text-sm transition-colors ${p.accent}`}
                >
                  <ShoppingBag size={16} />
                  {p.cta}
                  <ArrowUpRight size={16} />
                </a>
              </div>
            ))}
          </div>

          {/* Direct Store Info */}
          <div className="bg-white rounded-2xl border border-taam-tile p-6 md:p-8 mb-12">
            <h2 className="font-display text-taam-charcoal text-xl md:text-2xl mb-4">
              Gel-Al & Şube Bilgileri
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-accent text-sm text-taam-gray">
              <div className="flex items-start gap-2.5">
                <MapPin size={16} className="text-taam-red flex-shrink-0 mt-0.5" />
                <span>Mevlana Mah. 881. Sok. No: 13, Gaziosmanpaşa / İstanbul (TEM Cadde AVM)</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock size={16} className="text-taam-red flex-shrink-0 mt-0.5" />
                <span>Her Gün 10:00 – 22:00</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone size={16} className="text-taam-red flex-shrink-0 mt-0.5" />
                <a href="tel:+905393891537" className="text-taam-blue font-semibold hover:underline">
                  0539 389 15 37
                </a>
              </div>
            </div>
          </div>

          {/* Popular Delivery Categories */}
          <div className="mb-12">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-display text-taam-charcoal text-2xl">
                Sipariş Öncesi Menüyü İnceleyin
              </h2>
              <Link
                to="/menu"
                className="text-xs font-accent text-taam-blue hover:text-taam-red inline-flex items-center gap-1 font-semibold"
              >
                Tüm Menü <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {popularCategories.map((c) => (
                <Link
                  key={c.to}
                  to={c.to}
                  className="bg-white rounded-xl border border-taam-tile p-4 hover:border-taam-blue transition-colors flex items-center justify-between gap-3 group"
                >
                  <div>
                    <div className="font-display text-taam-charcoal text-lg group-hover:text-taam-blue transition-colors">
                      {c.label}
                    </div>
                    <div className="font-accent text-taam-gray text-xs mt-0.5">{c.price}</div>
                  </div>
                  <ArrowRight size={16} className="text-taam-gray group-hover:text-taam-blue group-hover:translate-x-0.5 transition-all" />
                </Link>
              ))}
            </div>
          </div>

          {/* FAQ */}
          <div>
            <h2 className="font-display text-taam-charcoal text-2xl mb-4">
              Online Sipariş Hakkında Sıkça Sorulanlar
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {faqs.map((faq) => (
                <div key={faq.q} className="bg-white rounded-2xl border border-taam-tile p-5">
                  <h3 className="font-display text-taam-charcoal text-lg mb-2">{faq.q}</h3>
                  <p className="font-accent text-taam-gray text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

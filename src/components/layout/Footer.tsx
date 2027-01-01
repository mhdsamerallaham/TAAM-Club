import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLangStore } from '@/hooks/useLang';
import { MapPin, Mail, Phone, Clock, ArrowUpRight } from 'lucide-react';
import { InstagramIcon, TikTokIcon } from '@/components/ui/Icons';
import { TaamLogo, TaamMotifs } from '@/components/ui/Logo';
import { toLocalizedPath } from '@/lib/langRoutes';

export default function Footer() {
  const { t } = useTranslation();
  const { lang, setLang } = useLangStore();
  const location = useLocation();
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();

  const switchLanguage = (nextLang: 'tr' | 'en') => {
    setLang(nextLang);
    const targetUrl = toLocalizedPath(location.pathname, nextLang);
    if (targetUrl !== location.pathname) {
      navigate(targetUrl);
    }
  };

  const navLinks = [
    { label: t('nav.home'), href: toLocalizedPath('/', lang) },
    { label: t('nav.menu'), href: toLocalizedPath('/menu', lang) },
    { label: t('nav.about'), href: toLocalizedPath('/about', lang) },
    { label: 'Franchise', href: toLocalizedPath('/franchise', lang) },
    { label: t('nav.blog', 'Blog'), href: toLocalizedPath('/blog', lang) },
    { label: t('nav.careers', lang === 'en' ? 'Careers' : 'Kariyer'), href: toLocalizedPath('/careers', lang) },
    { label: t('nav.contact'), href: toLocalizedPath('/contact', lang) },
  ];

  const guideLinks = [
    { label: lang === 'en' ? 'Table Reservation (Online)' : 'Yemek Rezervasyonu (Masa Ayırt)', href: toLocalizedPath('/rezervasyon', lang) },
    { label: lang === 'en' ? 'Accepted Meal Cards' : 'Geçerli Yemek Kartları (Setcard, Multinet...)', href: toLocalizedPath('/yemek-kartlari', lang) },
    { label: lang === 'en' ? 'Online Order (Yemeksepeti / Trendyol)' : 'Online Sipariş (Yemeksepeti / Trendyol)', href: toLocalizedPath('/online-siparis', lang) },
    { label: lang === 'en' ? 'Gaziosmanpasa Dining Guide' : 'Gaziosmanpaşa Yemek Yerleri Rehberi', href: toLocalizedPath('/blog/gaziosmanpasada-yeme-icme-rehberi', lang) },
    { label: lang === 'en' ? 'TAAM Club Guest Reviews' : 'TAAM Club Yorumları', href: toLocalizedPath('/blog/taam-club-yorumlari-misafir-deneyimleri', lang) },
    { label: lang === 'en' ? 'Location & Directions (TEM Cadde AVM)' : 'TAAM Club Nerede? (Ulaşım)', href: toLocalizedPath('/iletisim-ulasim', lang) },
    { label: lang === 'en' ? 'TEM Cadde AVM Guide' : 'TEM Cadde AVM Rehberi', href: toLocalizedPath('/blog/avmde-yemek-ve-dinlenme-molasi-tem-cadde-avm', lang) },
    { label: lang === 'en' ? 'Smash Burgers in Gaziosmanpasa' : 'Gaziosmanpaşa Smash Burger', href: toLocalizedPath('/menu/smash-burger', lang) },
    { label: lang === 'en' ? 'What Is Panuozzo? (Guide)' : 'Panuozzo Nedir? (Rehber)', href: toLocalizedPath('/blog/panuozzo-nedir-italyan-ekmegi-taam-yorumu', lang) },
    { label: lang === 'en' ? 'Panuozzo Selection' : 'Panuozzo Çeşitleri', href: toLocalizedPath('/menu/panuozzo', lang) },
    { label: lang === 'en' ? 'Breakfast Plates (08:00)' : 'Gaziosmanpaşa Kahvaltı (08:00)', href: toLocalizedPath('/menu/kahvalti', lang) },
  ];

  return (
    <footer className="bg-taam-charcoal text-white relative overflow-hidden" role="contentinfo">
      {/* Big watermark logo */}
      <div
        className="footer-logo-text absolute bottom-0 left-0 right-0 text-center pointer-events-none select-none opacity-5 flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <TaamLogo className="w-full max-w-4xl h-auto text-white" />
      </div>

      <div className="container-taam relative z-10">
        {/* Top section */}
        <div className="py-16 md:py-20 grid grid-cols-1 md:grid-cols-5 gap-10 md:gap-8 border-b border-white/10">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="mb-4">
              <Link to="/" aria-label="TAAM Club">
                <TaamLogo className="h-8 md:h-10 w-auto text-white" />
              </Link>
              <div className="mt-3">
                <TaamMotifs className="text-white/60" />
              </div>
            </div>
            <p className="text-white/70 font-accent text-sm leading-relaxed max-w-xs mt-3">
              by Güzide Mertcan
            </p>
            <p className="text-white/50 font-accent text-xs mt-1">
              {t('footer.tagline')}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
              <a
                href="https://www.instagram.com/taamclub/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm font-accent group"
                aria-label="TAAM Club Instagram sayfasını ziyaret et"
              >
                <InstagramIcon size={16} />
                @taamclub
                <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <a
                href="https://www.tiktok.com/@taamclub"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm font-accent group"
                aria-label="TAAM Club TikTok sayfasını ziyaret et"
              >
                <TikTokIcon size={15} />
                TikTok
                <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <a
                href="https://restoranim.net/istanbul/gaziosmanpasa/restoran/taam"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-white/60 hover:text-white transition-colors text-sm font-accent group"
                aria-label="TAAM Club Restoranım.net profili"
              >
                Restoranım.net
                <ArrowUpRight size={14} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="font-accent text-white/40 text-xs uppercase tracking-widest mb-5">
              {lang === 'en' ? 'Pages' : 'Sayfalar'}
            </h3>
            <ul className="flex flex-col gap-3" role="list">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-white/70 hover:text-white font-accent text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Guides & Local SEO */}
          <div>
            <h3 className="font-accent text-white/40 text-xs uppercase tracking-widest mb-5">
              {lang === 'en' ? 'Guides' : 'Rehberler'}
            </h3>
            <ul className="flex flex-col gap-3" role="list">
              {guideLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-white/70 hover:text-white font-accent text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-accent text-white/40 text-xs uppercase tracking-widest mb-5">
              {t('contact.title')}
            </h3>
            <ul className="flex flex-col gap-3" role="list">
              <li>
                <a
                  href="https://maps.app.goo.gl/LjcB8p5Uq7dKkBBA7"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 text-white/70 hover:text-white transition-colors group"
                >
                  <MapPin size={14} className="mt-0.5 flex-shrink-0 text-taam-red group-hover:scale-110 transition-transform" />
                  <span className="font-accent text-sm">{t('contact.addressValue')}</span>
                </a>
              </li>
              <li>
                <a
                  href="tel:+905393891537"
                  className="flex items-center gap-2 text-white/70 hover:text-white transition-colors font-accent text-sm"
                  aria-label="TAAM telefon numarası"
                >
                  <Phone size={14} className="flex-shrink-0 text-taam-red" />
                  0539 389 15 37
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@taamclub.com"
                  className="flex items-center gap-2 text-white/70 hover:text-white transition-colors font-accent text-sm"
                  aria-label="TAAM e-posta adresi"
                >
                  <Mail size={14} className="flex-shrink-0 text-taam-red" />
                  info@taamclub.com
                </a>
              </li>
              <li className="flex items-start gap-2 text-white/70">
                <Clock size={14} className="mt-0.5 flex-shrink-0 text-taam-red" />
                <span className="font-accent text-sm whitespace-pre-line">{t('contact.hoursValue')}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-white/40 text-xs font-accent">
            <span>© {currentYear} TAAM Club. {t('footer.rights')}</span>
            <span className="text-white/20">•</span>
            <Link
              to={toLocalizedPath('/gizlilik-ve-kvkk', lang)}
              className="text-white/55 hover:text-white transition-colors underline underline-offset-4"
            >
              {lang === 'en' ? 'Privacy, KVKK & Cookie Policy' : 'Gizlilik, KVKK & Çerez Politikası'}
            </Link>
            <span className="text-white/20">•</span>
            <a
              href="https://samer.life"
              target="_blank"
              rel="noopener noreferrer"
              className="text-white/40 hover:text-white transition-colors underline underline-offset-4"
            >
              Made by Samer
            </a>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => switchLanguage('tr')}
              className={`text-xs font-accent uppercase tracking-widest transition-colors ${lang === 'tr' ? 'text-white' : 'text-white/40 hover:text-white/70'}`}
              aria-label="Türkçe"
            >
              TR
            </button>
            <span className="text-white/20">|</span>
            <button
              onClick={() => switchLanguage('en')}
              className={`text-xs font-accent uppercase tracking-widest transition-colors ${lang === 'en' ? 'text-white' : 'text-white/40 hover:text-white/70'}`}
              aria-label="English"
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

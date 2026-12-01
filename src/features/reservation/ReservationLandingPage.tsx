import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CalendarCheck, Clock, MapPin, Search } from 'lucide-react';
import { useReservationModalStore } from './store';

export default function ReservationLandingPage() {
  const openModal = useReservationModalStore((s) => s.openModal);

  // Sayfa açılır açılmaz rezervasyon modalını otomatik aç
  useEffect(() => {
    openModal();
  }, [openModal]);

  return (
    <>
      <Helmet>
        <title>Masa Rezervasyonu | TAAM Club</title>
        <meta
          name="description"
          content="TAAM Club İstanbul için online masa rezervasyonu yapın. Her gün 10:00 – 22:00 arası açığız."
        />
        <link rel="canonical" href="https://www.taamclub.com/rezervasyon" />
        <meta property="og:title" content="Masa Rezervasyonu | TAAM Club" />
        <meta
          property="og:description"
          content="TAAM Club by Güzide Mertcan — Hızlı ve kolay online masa rezervasyonu."
        />
        <meta property="og:url" content="https://www.taamclub.com/rezervasyon" />
      </Helmet>

      <section className="min-h-[82vh] bg-taam-blue text-white pt-28 pb-20 flex items-center">
        <div className="container-taam max-w-2xl text-center">
          <span className="font-accent text-white/60 text-xs uppercase tracking-[0.2em] block mb-3">
            — TAAM Club • by Güzide Mertcan
          </span>
          <h1 className="text-display-md text-white leading-none mb-4">
            Masa Rezervasyonu
          </h1>
          <p className="font-accent text-white/75 text-sm sm:text-base max-w-md mx-auto mb-8 leading-relaxed">
            Saniyeler içinde kişi sayınızı, tarih ve saatinizi seçerek masanızı hemen ayırtın.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-10">
            <button
              type="button"
              onClick={openModal}
              className="btn-taam btn-taam-red text-sm px-8 py-4 w-full sm:w-auto inline-flex items-center justify-center gap-2"
            >
              <CalendarCheck size={18} />
              Rezervasyon Yap
            </button>
            <Link
              to="/rezervasyon-sorgula"
              className="btn-taam btn-taam-outline-white text-sm px-7 py-4 w-full sm:w-auto inline-flex items-center justify-center gap-2"
            >
              <Search size={16} />
              Kod ile Sorgula
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto text-left">
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex items-start gap-3">
              <Clock size={18} className="text-taam-red flex-shrink-0 mt-0.5" />
              <div className="font-accent text-xs">
                <div className="text-white/60 uppercase tracking-wider mb-0.5">Çalışma Saatleri</div>
                <div className="text-white font-semibold">Her Gün: 10:00 – 22:00</div>
              </div>
            </div>
            <a
              href="https://maps.app.goo.gl/Dwh1QSCFFZ69qjvt6"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 p-4 flex items-start gap-3 transition-colors"
            >
              <MapPin size={18} className="text-taam-red flex-shrink-0 mt-0.5" />
              <div className="font-accent text-xs">
                <div className="text-white/60 uppercase tracking-wider mb-0.5">Konum</div>
                <div className="text-white font-semibold">TAAM Club, İstanbul →</div>
              </div>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

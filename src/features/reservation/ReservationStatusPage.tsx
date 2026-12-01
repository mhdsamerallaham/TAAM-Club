import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Calendar, CalendarPlus, Clock, Loader2, Search, Users } from 'lucide-react';
import { lookupReservationByCode } from './api';
import { useReservationModalStore } from './store';
import type { Reservation } from './types';
import { buildGoogleCalendarUrl, formatTurkishDate, getStatusMeta } from './utils';

export default function ReservationStatusPage() {
  const openModal = useReservationModalStore((s) => s.openModal);
  const [code, setCode] = useState('');
  const [phoneLast4, setPhoneLast4] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [found, setFound] = useState<Partial<Reservation> | null>(null);

  async function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFound(null);
    if (!code.trim() || phoneLast4.replace(/\D/g, '').length !== 4) {
      setError('Lütfen rezervasyon kodunuzu ve telefon numaranızın son 4 hanesini girin.');
      return;
    }
    setLoading(true);
    try {
      const res = await lookupReservationByCode(code, phoneLast4);
      if (!res.ok || !res.reservation) {
        setError(res.message || 'Rezervasyon bulunamadı.');
        return;
      }
      setFound(res.reservation);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Rezervasyon Sorgula | TAAM Club</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16">
        <div className="container-taam">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — TAAM Club
          </span>
          <h1 className="text-display-md text-white leading-none">Rezervasyon Sorgula</h1>
          <p className="font-accent text-white/70 text-sm mt-3 max-w-md">
            Rezervasyon kodunuz ve telefon numaranızın son 4 hanesi ile güncel durumunuzu öğrenebilirsiniz.
          </p>
        </div>
      </div>

      <section className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-xl">
          <div className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 shadow-xs">
            <form onSubmit={handleLookup} className="space-y-4">
              <div>
                <label htmlFor="rz-lookup-code" className="block font-accent text-xs font-bold text-taam-charcoal mb-1.5">
                  Rezervasyon Kodu
                </label>
                <input
                  id="rz-lookup-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Örn: TAAM-2026-0001"
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 font-accent text-sm focus:outline-none focus:border-[#0A1F5C]"
                  required
                />
              </div>

              <div>
                <label htmlFor="rz-lookup-phone" className="block font-accent text-xs font-bold text-taam-charcoal mb-1.5">
                  Telefon Numaranızın Son 4 Hanesi
                </label>
                <input
                  id="rz-lookup-phone"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={phoneLast4}
                  onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Örn: 4567"
                  className="w-full px-4 py-3 rounded-xl border border-gray-300 font-accent text-sm focus:outline-none focus:border-[#0A1F5C]"
                  required
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 font-accent text-xs">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-taam btn-taam-primary text-sm py-3.5 inline-flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
                Durumu Sorgula
              </button>
            </form>

            {found && found.status && (
              <div className="mt-6 pt-6 border-t border-gray-100 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-accent text-xs text-gray-500">Rezervasyon Kodu</div>
                    <div className="font-display text-2xl text-[#0A1F5C]">{found.reservation_code}</div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full border font-accent text-xs font-bold ${
                      getStatusMeta(found.status).badgeClass
                    }`}
                  >
                    {getStatusMeta(found.status).label}
                  </span>
                </div>

                <div className="rounded-xl bg-taam-off-white p-4 space-y-2 font-accent text-sm">
                  <div className="flex items-center gap-2">
                    <Users size={15} className="text-[#0A1F5C]" />
                    <span>
                      <strong>{found.full_name}</strong> — {found.guest_count} Kişi
                    </span>
                  </div>
                  {found.reservation_date && (
                    <div className="flex items-center gap-2">
                      <Calendar size={15} className="text-[#0A1F5C]" />
                      <span>{formatTurkishDate(found.reservation_date)}</span>
                    </div>
                  )}
                  {found.reservation_time && (
                    <div className="flex items-center gap-2">
                      <Clock size={15} className="text-[#0A1F5C]" />
                      <span>{found.reservation_time}</span>
                    </div>
                  )}
                </div>

                {found.reservation_date && found.reservation_time && found.status !== 'cancelled' && (
                  <a
                    href={buildGoogleCalendarUrl(found as Reservation)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl border border-[#0A1F5C] text-[#0A1F5C] hover:bg-[#0A1F5C] hover:text-white font-accent text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <CalendarPlus size={15} />
                    Google Takvime Ekle
                  </a>
                )}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-gray-100 text-center">
              <button
                type="button"
                onClick={openModal}
                className="font-accent text-xs font-bold text-[#0A1F5C] hover:text-[#E8291C] underline cursor-pointer"
              >
                Yeni Rezervasyon Oluştur →
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

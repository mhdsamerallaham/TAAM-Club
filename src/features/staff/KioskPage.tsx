import { useEffect, useState, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { LogIn, LogOut, CheckCircle2, RefreshCw, Lock } from 'lucide-react';
import { staffFetch } from './api';

interface ActiveQr {
  tokenId: string;
  actionType: 'in' | 'out';
  qrDataUrl: string;
  expiresAtMs: number;
}

interface GreetingState {
  actionType: 'in' | 'out';
  greeting: string;
  timeIstanbul: string;
}

/**
 * İşletme Kiosk Ekranı (Gizli Path).
 * - Menü, header, footer, ana siteye hiçbir link YOKTUR.
 * - Sadece 2 büyük buton: GİRİŞ ve ÇIKIŞ.
 * - Personel QR'ı okutunca 5 sn yalnızca karşılama mesajı ("Hoş geldiniz, <Ad>" / "Görüşmek üzere, <Ad>")
 *   ve saat gösterilir; personel no, telefon, pozisyon gibi hiçbir ek veri gösterilmez.
 */
export default function KioskPage() {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [deviceLabel, setDeviceLabel] = useState('İşletme Kiosk');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [activeQr, setActiveQr] = useState<ActiveQr | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [qrError, setQrError] = useState('');
  const [greeting, setGreeting] = useState<GreetingState | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    staffFetch<{ authenticated: boolean; deviceLabel?: string }>('/api/staff/kiosk?action=me')
      .then((res) => {
        if (!active) return;
        setAuthenticated(Boolean(res.authenticated));
        if (res.deviceLabel) setDeviceLabel(res.deviceLabel);
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    setSubmitting(true);
    try {
      await staffFetch('/api/staff/kiosk?action=login', {
        method: 'POST',
        body: { password, deviceLabel },
      });
      setPassword('');
      setAuthenticated(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally {
      setSubmitting(false);
    }
  }

  async function requestQr(actionType: 'in' | 'out') {
    setQrError('');
    setGreeting(null);
    setSubmitting(true);
    try {
      if (!navigator.geolocation) {
        throw new Error(
          'Tarayıcınız konum doğrulamasını desteklemiyor. QR kodu yalnızca işletme konumundan oluşturulabilir.',
        );
      }

      const coords = await new Promise<{ lat: number; lng: number }>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          (geoErr) => {
            if (geoErr.code === geoErr.PERMISSION_DENIED) {
              reject(
                new Error(
                  'Konum izni reddedildi. QR kodu oluşturabilmek için tarayıcıdan konum izni vermeli ve işletmede bulunmalısınız.',
                ),
              );
            } else {
              reject(
                new Error(
                  'Konumunuz alınamadı. Lütfen cihaz konum servislerini açıp tekrar deneyin.',
                ),
              );
            }
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 15000 },
        );
      });

      const res = await staffFetch<{
        tokenId: string;
        actionType: 'in' | 'out';
        qrDataUrl: string;
        expiresAt: string;
        ttlSeconds: number;
        serverNow: string;
      }>('/api/staff/kiosk?action=token', {
        method: 'POST',
        body: { actionType, lat: coords.lat, lng: coords.lng },
      });
      // Sunucu saat farkını dikkate alarak yerel geri sayım hedefi belirle
      const ttlMs = Math.max(1000, new Date(res.expiresAt).getTime() - new Date(res.serverNow).getTime());
      setActiveQr({
        tokenId: res.tokenId,
        actionType: res.actionType,
        qrDataUrl: res.qrDataUrl,
        expiresAtMs: Date.now() + ttlMs,
      });
      setSecondsLeft(Math.ceil(ttlMs / 1000));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'QR oluşturulamadı.';
      setQrError(msg);
      if (msg.includes('oturum')) {
        setAuthenticated(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Geri sayım zamanlayıcısı (süre dolunca butonlara döner)
  useEffect(() => {
    if (!activeQr) return;
    const id = window.setInterval(() => {
      const rem = Math.ceil((activeQr.expiresAtMs - Date.now()) / 1000);
      if (rem <= 0) {
        setActiveQr(null);
        setSecondsLeft(0);
      } else {
        setSecondsLeft(rem);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [activeQr]);

  // 2 sn hafif polling — personel QR'ı okutunca 5 sn onay gösterip butonlara döner
  useEffect(() => {
    if (!activeQr) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await staffFetch<{
          status: 'pending' | 'used' | 'expired' | 'not_found';
          actionType?: 'in' | 'out';
          greeting?: string;
          timeIstanbul?: string;
        }>(`/api/staff/kiosk?action=status&tokenId=${encodeURIComponent(activeQr.tokenId)}`);

        if (cancelled) return;
        if (res.status === 'used' && res.greeting) {
          setActiveQr(null);
          setGreeting({
            actionType: res.actionType || activeQr.actionType,
            greeting: res.greeting,
            timeIstanbul: res.timeIstanbul || '',
          });
          if (resetTimerRef.current) window.clearTimeout(resetTimerRef.current);
          resetTimerRef.current = window.setTimeout(() => {
            setGreeting(null);
          }, 5000);
        } else if (res.status === 'expired' || res.status === 'not_found') {
          setActiveQr(null);
        }
      } catch {
        // Polling hata yutulur, bir sonraki tikte yeniden denenir
      }
    };

    const interval = window.setInterval(() => {
      if (!document.hidden) void poll();
    }, 2500);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeQr]);

  return (
    <div className="min-h-screen bg-taam-blue text-white flex flex-col items-center justify-center p-6 select-none">
      <Helmet>
        <title>TAAM Personel Giriş-Çıkış Yönetim Sistemi</title>
        <meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai" />
        <link rel="icon" type="image/png" sizes="192x192" href="/qr-app-icon-192.png" />
        <link rel="apple-touch-icon" href="/qr-app-icon-192.png" />
      </Helmet>

      {/* Kurumsal Başlık */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 font-accent text-[11px] uppercase tracking-widest text-white/80 mb-2">
          TAAM Club
        </div>
        <h1 className="font-display text-2xl sm:text-4xl tracking-wide text-white leading-tight">
          TAAM Personel Giriş-Çıkış Yönetim Sistemi
        </h1>
        <p className="font-accent text-xs sm:text-sm text-white/70 mt-1">
          QR Kod ile Güvenli Mesai Takip Ekranı
        </p>
      </div>

      {loading ? (
        <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin" />
      ) : !authenticated ? (
        <div className="w-full max-w-sm bg-white text-taam-charcoal rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-taam-blue/10 text-taam-blue mx-auto mb-4">
            <Lock size={24} />
          </div>
          <h1 className="font-display text-2xl text-center text-taam-charcoal mb-1">Kiosk Erişimi</h1>
          <p className="font-accent text-xs text-taam-gray text-center mb-6">
            Devam etmek için işletme kiosk şifresini girin.
          </p>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                Cihaz Adı
              </label>
              <input
                type="text"
                value={deviceLabel}
                onChange={(e) => setDeviceLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                maxLength={80}
                required
              />
            </div>
            <div>
              <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                Kiosk Şifresi
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                autoComplete="current-password"
                required
              />
            </div>
            {loginError && (
              <div className="text-xs font-accent text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                {loginError}
              </div>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? 'Giriş yapılıyor...' : 'Kiosk Oturumunu Başlat'}
            </button>
          </form>
        </div>
      ) : greeting ? (
        <div className="w-full max-w-xl bg-white text-taam-charcoal rounded-3xl p-10 text-center shadow-2xl space-y-5">
          <div
            className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center ${
              greeting.actionType === 'in' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <CheckCircle2 size={46} />
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-taam-charcoal leading-tight">
            {greeting.greeting}
          </h1>
          <div className="font-display text-3xl text-taam-blue">{greeting.timeIstanbul}</div>
        </div>
      ) : activeQr ? (
        <div className="w-full max-w-md bg-white text-taam-charcoal rounded-3xl p-8 text-center shadow-2xl space-y-5">
          <div
            className={`inline-block px-4 py-1.5 rounded-full text-xs font-accent font-bold uppercase tracking-widest ${
              activeQr.actionType === 'in'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-red-100 text-red-800'
            }`}
          >
            {activeQr.actionType === 'in' ? 'GİRİŞ QR KODU' : 'ÇIKIŞ QR KODU'}
          </div>

          <div className="bg-white p-3 rounded-2xl border-2 border-taam-tile inline-block">
            <img
              src={activeQr.qrDataUrl}
              alt="Mesai QR Kodu"
              width={320}
              height={320}
              className="w-64 h-64 sm:w-72 sm:h-72 mx-auto"
            />
          </div>

          <div className="font-display text-3xl text-taam-blue">{secondsLeft} sn</div>

          <div className="flex gap-3 justify-center pt-1">
            <button
              type="button"
              onClick={() => void requestQr(activeQr.actionType)}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-taam-off-white border border-taam-tile text-taam-charcoal font-accent text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw size={14} /> Yenile
            </button>
            <button
              type="button"
              onClick={() => setActiveQr(null)}
              className="px-4 py-2.5 rounded-xl bg-taam-charcoal text-white font-accent text-xs font-semibold"
            >
              İptal
            </button>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-3xl space-y-6">
          {qrError && (
            <div className="bg-red-500/20 border border-red-300/40 text-white rounded-2xl p-4 text-center font-accent text-sm">
              {qrError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void requestQr('in')}
              className="h-56 sm:h-72 rounded-3xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] transition-all shadow-2xl flex flex-col items-center justify-center gap-4 text-white disabled:opacity-60"
            >
              <LogIn size={56} />
              <span className="font-display text-5xl tracking-wide">GİRİŞ</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void requestQr('out')}
              className="h-56 sm:h-72 rounded-3xl bg-taam-red hover:opacity-95 active:scale-[0.99] transition-all shadow-2xl flex flex-col items-center justify-center gap-4 text-white disabled:opacity-60"
            >
              <LogOut size={56} />
              <span className="font-display text-5xl tracking-wide">ÇIKIŞ</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

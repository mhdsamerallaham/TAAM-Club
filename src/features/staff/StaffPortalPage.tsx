import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  AlertTriangle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Info,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  QrCode,
  ShieldAlert,
  Timer,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { staffFetch } from './api';
import { formatMinutesAsHours, toIstanbulParts } from './attendanceCalc';

const QrScanner = lazy(() => import('./QrScanner'));
import type {
  ConsentDocument,
  MonthlyAttendanceSummary,
  StaffEmployeePublic,
} from './types';

type AuthScreen = 'login' | 'register' | 'forgot';

interface MeResponse {
  authenticated: boolean;
  employee?: StaffEmployeePublic;
  needsEmailUpdate?: boolean;
  pendingConsents?: ConsentDocument[];
}

interface PortalScheduleDay {
  date: string;
  dayLabel: string;
  isToday: boolean;
  isOffDay: boolean;
  shiftName: string;
  startTime: string | null;
  endTime: string | null;
}

interface PortalWeekSchedule {
  weekStart: string;
  weekEnd: string;
  hasSavedSchedule: boolean;
  days: PortalScheduleDay[];
}

interface SummaryResponse {
  month: string;
  summary: MonthlyAttendanceSummary;
  isClockedIn: boolean;
  activeClockInIso?: string | null;
  lastActionTime: string | null;
  geofenceEnabled: boolean;
  today?: {
    dateIstanbul: string;
    isOffDay: boolean;
    shiftName: string;
    startTime: string | null;
    endTime: string | null;
    workedMinutes: number;
    firstInTime: string | null;
    lastOutTime: string | null;
    lateMinutes: number;
    officialEndUtc: string | null;
  };
  weeklySchedule?: PortalWeekSchedule;
  nextWeekSchedule?: PortalWeekSchedule;
  autoCheckoutPolicy?: {
    shiftHours: number;
    graceHours: number;
  };
}

function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatShortTrDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-');
  return `${d}.${m}`;
}

const FULL_DAY_NAME: Record<string, string> = {
  Pzt: 'Pazartesi',
  Sal: 'Salı',
  Çar: 'Çarşamba',
  Per: 'Perşembe',
  Cum: 'Cuma',
  Cmt: 'Cumartesi',
  Paz: 'Pazar',
};

const PORTAL_ME_CACHE_KEY = 'taam_staff_me_v1';
const PORTAL_SUMMARY_CACHE_PREFIX = 'taam_staff_summary_v1_';

function readSessionCache<T>(key: string): T | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: T; expiresAt: number };
    if (parsed.expiresAt > Date.now()) return parsed.data;
    sessionStorage.removeItem(key);
    return null;
  } catch {
    return null;
  }
}

function writeSessionCache<T>(key: string, data: T, ttlMs = 120_000): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(key, JSON.stringify({ data, expiresAt: Date.now() + ttlMs }));
  } catch {
    // ignore storage quota errors
  }
}

function clearPortalSessionCache(): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(PORTAL_ME_CACHE_KEY);
    for (let i = sessionStorage.length - 1; i >= 0; i -= 1) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(PORTAL_SUMMARY_CACHE_PREFIX)) {
        sessionStorage.removeItem(k);
      }
    }
  } catch {
    // ignore
  }
}

/**
 * Saniyede bir yalnızca bu küçük bileşen yeniden render edilir;
 * 1600 satırlık ana StaffPortalPage hiç yeniden render edilmez (mobilde akıcı performans).
 */
function LiveShiftCountdown({
  activeInMs,
  officialEndMs,
  firstInTime,
  endTime,
  lateMinutes,
  autoCheckoutShiftH,
  autoCheckoutGraceH,
}: {
  activeInMs: number;
  officialEndMs: number | null;
  firstInTime: string | null;
  endTime: string | null;
  lateMinutes: number;
  autoCheckoutShiftH: number;
  autoCheckoutGraceH: number;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const elapsedMs = Math.max(0, nowMs - activeInMs);
  const remainingMs = officialEndMs !== null ? officialEndMs - nowMs : null;
  const shiftTotalMs =
    officialEndMs !== null ? Math.max(1, officialEndMs - activeInMs) : 8 * 60 * 60 * 1000;
  const todayProgressPct = Math.min(100, Math.round((elapsedMs / shiftTotalMs) * 100));

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl bg-taam-off-white border border-taam-tile p-4 text-center space-y-1.5">
        {remainingMs !== null && remainingMs > 0 ? (
          <>
            <div className="font-accent text-xs uppercase tracking-wider text-taam-gray font-semibold">
              Mesai Bitimine Kalan Süre
            </div>
            <div className="font-mono font-bold text-4xl text-taam-blue tracking-wider">
              {formatCountdownMs(remainingMs)}
            </div>
            <div className="font-accent text-xs sm:text-sm text-taam-charcoal/80">
              Giriş: <strong>{firstInTime ?? '—'}</strong>
              {endTime ? (
                <>
                  {' '}· Resmi Çıkış: <strong>{endTime}</strong>
                </>
              ) : null}
            </div>
          </>
        ) : (
          <>
            <div className="font-accent text-xs uppercase tracking-wider text-emerald-700 font-semibold">
              Resmi Mesai Süresi Tamamlandı
            </div>
            <div className="font-mono font-bold text-3xl text-emerald-700 tracking-wider">
              +{formatCountdownMs(Math.abs(remainingMs ?? 0))}
            </div>
            <div className="font-accent text-xs sm:text-sm text-taam-charcoal/80">
              Çıkış yapmayı unutmayın · Şu an içeridesiniz
            </div>
          </>
        )}
      </div>

      <div className="w-full h-3 bg-taam-off-white rounded-full overflow-hidden border border-taam-tile">
        <div
          className={`h-full transition-all duration-500 ${
            remainingMs !== null && remainingMs <= 0 ? 'bg-emerald-600' : 'bg-taam-blue'
          }`}
          style={{ width: `${todayProgressPct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-center font-accent">
        <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
          <div className="text-xs text-taam-gray">Şu An Çalışılan</div>
          <div className="font-mono font-bold text-base text-taam-charcoal mt-1">
            {formatCountdownMs(elapsedMs)}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
          <div className="text-xs text-taam-gray">Bugün Geç Kalma</div>
          <div
            className={`font-bold text-base mt-1 ${
              lateMinutes > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {lateMinutes > 0 ? `${lateMinutes} dk` : 'Zamanında'}
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-accent text-amber-950 leading-relaxed">
        <Info size={16} className="flex-shrink-0 mt-0.5 text-amber-700" />
        <span>
          Çıkış okutmazsanız sistem {autoCheckoutShiftH} saat mesai + {autoCheckoutGraceH} saat bekleme sonrası resmi çıkış saatinden (mesaisiz) otomatik çıkış yapar.
        </span>
      </div>
    </div>
  );
}

export default function StaffPortalPage() {
  const defaultMonth = toIstanbulParts(new Date()).dateStr.slice(0, 7);
  const [cachedInitialMe] = useState<MeResponse | null>(() =>
    readSessionCache<MeResponse>(PORTAL_ME_CACHE_KEY),
  );
  const [loading, setLoading] = useState(!cachedInitialMe);
  const [me, setMe] = useState<MeResponse>(cachedInitialMe ?? { authenticated: false });
  const [authScreen, setAuthScreen] = useState<AuthScreen>('login');

  // Form states
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [consentDocs, setConsentDocs] = useState<ConsentDocument[]>([]);
  const [acceptedMap, setAcceptedMap] = useState<Record<string, boolean>>({});
  const [openDoc, setOpenDoc] = useState<ConsentDocument | null>(null);

  // Forgot password OTP states
  const [forgotStep, setForgotStep] = useState<'request' | 'verify'>('request');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');

  // Status messages
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  // Portal dashboard states
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [summaryData, setSummaryData] = useState<SummaryResponse | null>(() =>
    readSessionCache<SummaryResponse>(`${PORTAL_SUMMARY_CACHE_PREFIX}${defaultMonth}`),
  );
  const [scheduleTab, setScheduleTab] = useState<'current' | 'next'>('current');
  const [scannerAction, setScannerAction] = useState<'in' | 'out' | null>(null);
  const [pendingCameraQr, setPendingCameraQr] = useState<{
    token: string;
    action?: 'in' | 'out';
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    const params = new URLSearchParams(window.location.search);
    const qt = params.get('qt')?.trim() || '';
    const qa = params.get('qa')?.trim() || '';
    if (qt.length >= 16) {
      return { token: qt, action: qa === 'in' || qa === 'out' ? qa : undefined };
    }
    return null;
  });
  const [autoScanning, setAutoScanning] = useState(false);
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
    time?: string;
  } | null>(null);

  // Delete account modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);

  const loadMe = useCallback(async () => {
    try {
      const data = await staffFetch<MeResponse>('/api/staff/auth?action=me');
      setMe(data);
      if (data.authenticated) writeSessionCache(PORTAL_ME_CACHE_KEY, data, 120_000);
      else clearPortalSessionCache();
    } catch {
      setMe({ authenticated: false });
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSummary = useCallback(async (month: string) => {
    try {
      const data = await staffFetch<SummaryResponse>(
        `/api/staff/portal?action=summary&month=${encodeURIComponent(month)}`,
      );
      setSummaryData(data);
      writeSessionCache(`${PORTAL_SUMMARY_CACHE_PREFIX}${month}`, data, 90_000);
    } catch {
      // ignore if pending
    }
  }, []);

  useEffect(() => {
    let active = true;
    staffFetch<MeResponse>('/api/staff/auth?action=me')
      .then((data) => {
        if (!active) return;
        setMe(data);
        if (data.authenticated) writeSessionCache(PORTAL_ME_CACHE_KEY, data, 120_000);
        else clearPortalSessionCache();
      })
      .catch(() => {
        if (active) setMe({ authenticated: false });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authScreen === 'register' && consentDocs.length === 0) {
      void staffFetch<{ documents: ConsentDocument[] }>('/api/staff/auth?action=consents')
        .then((res) => setConsentDocs(res.documents || []))
        .catch(() => null);
    }
  }, [authScreen, consentDocs.length]);

  useEffect(() => {
    let active = true;
    if (
      me.authenticated &&
      me.employee?.status === 'active' &&
      !me.employee.must_change_password &&
      !me.needsEmailUpdate &&
      (!me.pendingConsents || me.pendingConsents.length === 0)
    ) {
      staffFetch<SummaryResponse>(
        `/api/staff/portal?action=summary&month=${encodeURIComponent(selectedMonth)}`,
      )
        .then((data) => {
          if (!active) return;
          setSummaryData(data);
          writeSessionCache(`${PORTAL_SUMMARY_CACHE_PREFIX}${selectedMonth}`, data, 90_000);
        })
        .catch(() => null);
    }
    return () => {
      active = false;
    };
  }, [me, selectedMonth]);

  // Normal kameradan gelen ?qt=...&qa=... parametrelerini URL'den hemen temizle
  useEffect(() => {
    if (!pendingCameraQr || typeof window === 'undefined') return;
    if (window.location.search.includes('qt=')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [pendingCameraQr]);

  // Normal kameradan QR okutulup gelindiyse ve personel aktif oturumdaysa otomatik giriş/çıkış yap
  useEffect(() => {
    if (!pendingCameraQr) return;
    const isReady =
      me.authenticated &&
      me.employee?.status === 'active' &&
      !me.employee.must_change_password &&
      !me.needsEmailUpdate &&
      (!me.pendingConsents || me.pendingConsents.length === 0);
    if (!isReady) return;

    let active = true;
    const qrPayload = JSON.stringify({
      t: pendingCameraQr.token,
      a: pendingCameraQr.action,
    });
    const expectedAction = pendingCameraQr.action ?? null;

    Promise.resolve()
      .then(() => {
        if (!active) return;
        setPendingCameraQr(null);
        setAutoScanning(true);
        setScanResult(null);
      })
      .then(() =>
        staffFetch<{
          ok: boolean;
          greeting: string;
          recordedTimeIstanbul: string;
        }>('/api/staff/portal?action=scan', {
          method: 'POST',
          body: { qrData: qrPayload, expectedAction },
        }),
      )
      .then((res) => {
        if (!active) return;
        setScanResult({
          ok: true,
          message: res.greeting,
          time: res.recordedTimeIstanbul,
        });
        return loadSummary(selectedMonth);
      })
      .catch((err) => {
        if (!active) return;
        setScanResult({
          ok: false,
          message: err instanceof Error ? err.message : 'QR okutma başarısız.',
        });
      })
      .finally(() => {
        if (active) setAutoScanning(false);
      });

    return () => {
      active = false;
    };
  }, [pendingCameraQr, me, selectedMonth, loadSummary]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      await staffFetch('/api/staff/auth?action=login', {
        method: 'POST',
        body: { phone, password },
      });
      setPassword('');
      await loadMe();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const acceptedConsents = consentDocs
      .filter((d) => acceptedMap[`${d.document_type}:${d.version}`])
      .map((d) => ({ document_type: d.document_type, version: d.version }));

    if (acceptedConsents.length < consentDocs.length) {
      setErrorMsg('Kayıt olmak için KVKK Aydınlatma Metni ve Personel Takip Sözleşmesini onaylamalısınız.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await staffFetch<{ message?: string }>('/api/staff/auth?action=register', {
        method: 'POST',
        body: { fullName, phone, email, password, acceptedConsents },
      });
      setPassword('');
      setInfoMsg(res.message || 'Kaydınız alındı.');
      await loadMe();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Kayıt başarısız.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotRequest(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const res = await staffFetch<{ message?: string }>('/api/staff/auth?action=forgot-password', {
        method: 'POST',
        body: { phone },
      });
      setInfoMsg(res.message || 'Doğrulama kodu gönderildi.');
      setForgotStep('verify');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Kod gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotVerify(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const res = await staffFetch<{ message?: string }>('/api/staff/auth?action=reset-password', {
        method: 'POST',
        body: { phone, otpCode, newPassword },
      });
      setInfoMsg(res.message || 'Şifreniz güncellendi.');
      setOtpCode('');
      setNewPassword('');
      setForgotStep('request');
      setAuthScreen('login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Şifre sıfırlama başarısız.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForcedPasswordChange(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await staffFetch('/api/staff/auth?action=change-password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      await loadMe();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Şifre güncellenemedi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailComplete(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await staffFetch('/api/staff/auth?action=update-email', {
        method: 'POST',
        body: { email },
      });
      setEmail('');
      await loadMe();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'E-posta kaydedilemedi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAcceptUpdatedConsents(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    const pending = me.pendingConsents || [];
    const acceptedConsents = pending
      .filter((d) => acceptedMap[`${d.document_type}:${d.version}`])
      .map((d) => ({ document_type: d.document_type, version: d.version }));
    if (acceptedConsents.length < pending.length) {
      setErrorMsg('Devam etmek için tüm güncel metinleri onaylamalısınız.');
      return;
    }
    setSubmitting(true);
    try {
      await staffFetch('/api/staff/portal?action=accept-consents', {
        method: 'POST',
        body: { acceptedConsents },
      });
      await loadMe();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Onay kaydedilemedi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await staffFetch('/api/staff/auth?action=logout', { method: 'POST' }).catch(() => null);
    clearPortalSessionCache();
    setMe({ authenticated: false });
    setSummaryData(null);
    setScanResult(null);
  }

  async function handleQrDetected(qrData: string) {
    const expectedAction = scannerAction;
    setScannerAction(null);
    setScanResult(null);
    setSubmitting(true);

    try {
      let coords: { lat?: number; lng?: number } = {};
      if (summaryData?.geofenceEnabled && navigator.geolocation) {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve({}),
            { enableHighAccuracy: true, timeout: 6000 },
          );
        });
      }

      const res = await staffFetch<{
        ok: boolean;
        greeting: string;
        recordedTimeIstanbul: string;
      }>('/api/staff/portal?action=scan', {
        method: 'POST',
        body: { qrData, expectedAction, ...coords },
      });

      setScanResult({
        ok: true,
        message: res.greeting,
        time: res.recordedTimeIstanbul,
      });
      await loadSummary(selectedMonth);
    } catch (err) {
      setScanResult({
        ok: false,
        message: err instanceof Error ? err.message : 'QR okutma başarısız.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteAccount(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await staffFetch('/api/staff/auth?action=delete-account', {
        method: 'POST',
        body: { password: deletePassword, confirmed: deleteConfirmed },
      });
      setShowDeleteModal(false);
      setDeletePassword('');
      setDeleteConfirmed(false);
      setMe({ authenticated: false });
      setInfoMsg('Hesabınız ve kişisel verileriniz kalıcı olarak silindi.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Hesap silinemedi.');
    } finally {
      setSubmitting(false);
    }
  }

  const helmetMeta = (
    <Helmet>
      <title>Personel Mesai Sistemi</title>
      <meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai" />
    </Helmet>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-taam-blue flex items-center justify-center">
        {helmetMeta}
        <div className="w-9 h-9 border-4 border-white/30 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  // ─── 1. GİRİŞ / KAYIT / ŞİFREMİ UNUTTUM (Oturum yokken) ───────────────────
  if (!me.authenticated || !me.employee) {
    return (
      <div className="min-h-screen bg-taam-off-white flex flex-col items-center justify-center p-4">
        {helmetMeta}
        <div className="w-full max-w-md bg-white rounded-2xl border border-taam-tile shadow-sm p-6 sm:p-8 space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-taam-blue text-white flex items-center justify-center mx-auto mb-3">
              <QrCode size={24} />
            </div>
            <h1 className="font-display text-2xl text-taam-charcoal">Personel Mesai Portalı</h1>
            <p className="font-accent text-xs text-taam-gray mt-1">
              {authScreen === 'login'
                ? 'Telefon numaranız ve şifrenizle giriş yapın.'
                : authScreen === 'register'
                  ? 'Yeni personel kaydı oluşturun.'
                  : 'Kayıtlı e-postanıza gelecek 6 haneli kodla şifrenizi yenileyin.'}
            </p>
          </div>

          {pendingCameraQr && (
            <div className="bg-taam-blue/10 border border-taam-blue/25 text-taam-blue rounded-xl p-3 text-xs font-accent text-center font-semibold">
              {pendingCameraQr.action === 'out'
                ? 'Çıkış QR kodunuz algılandı. İşlemi tamamlamak için oturum açın.'
                : 'Giriş QR kodunuz algılandı. İşlemi tamamlamak için oturum açın.'}
            </div>
          )}

          {/* Sekme değiştirici */}
          <div className="grid grid-cols-2 gap-1.5 bg-taam-off-white p-1 rounded-xl font-accent text-xs">
            <button
              type="button"
              onClick={() => {
                setAuthScreen('login');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`py-2 rounded-lg font-semibold transition-colors ${
                authScreen === 'login' ? 'bg-taam-blue text-white' : 'text-taam-gray'
              }`}
            >
              Giriş Yap
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthScreen('register');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`py-2 rounded-lg font-semibold transition-colors ${
                authScreen === 'register' ? 'bg-taam-blue text-white' : 'text-taam-gray'
              }`}
            >
              Kayıt Ol
            </button>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs font-accent">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-accent">
              {infoMsg}
            </div>
          )}

          {authScreen === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                  Telefon Numarası
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05XX XXX XX XX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                  autoComplete="tel"
                  required
                />
              </div>
              <div>
                <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                  Şifre
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                  autoComplete="current-password"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm disabled:opacity-60"
              >
                {submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}
              </button>
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthScreen('forgot');
                    setForgotStep('request');
                    setErrorMsg('');
                    setInfoMsg('');
                  }}
                  className="font-accent text-xs text-taam-blue font-semibold hover:underline"
                >
                  Şifremi unuttum
                </button>
                <span className="font-accent text-[11px] text-taam-gray">
                  Veya yöneticinizden sıfırlama isteyin
                </span>
              </div>
            </form>
          )}

          {authScreen === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Adınız Soyadınız"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                  required
                />
              </div>
              <div>
                <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                  Telefon Numarası
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05XX XXX XX XX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                  required
                />
              </div>
              <div>
                <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                  E-posta Adresi <span className="text-taam-gray font-normal">(şifre sıfırlama için)</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@eposta.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                  required
                />
              </div>
              <div>
                <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                  Şifre <span className="text-taam-gray font-normal">(en az 8 karakter)</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                  required
                />
              </div>

              <div className="space-y-2 pt-1">
                {consentDocs.map((doc) => {
                  const k = `${doc.document_type}:${doc.version}`;
                  return (
                    <label
                      key={k}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-taam-off-white border border-taam-tile text-xs font-accent text-taam-charcoal cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(acceptedMap[k])}
                        onChange={(e) => setAcceptedMap((prev) => ({ ...prev, [k]: e.target.checked }))}
                        className="mt-0.5"
                      />
                      <span>
                        <button
                          type="button"
                          onClick={(ev) => {
                            ev.preventDefault();
                            setOpenDoc(doc);
                          }}
                          className="text-taam-blue font-semibold underline mr-1"
                        >
                          {doc.title}
                        </button>
                        metnini okudum ve onaylıyorum.
                      </span>
                    </label>
                  );
                })}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm disabled:opacity-60"
              >
                {submitting ? 'Kaydediliyor...' : 'Kayıt Ol'}
              </button>
            </form>
          )}

          {authScreen === 'forgot' && (
            <div className="space-y-4">
              {forgotStep === 'request' ? (
                <form onSubmit={handleForgotRequest} className="space-y-3.5">
                  <div>
                    <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                      Kayıtlı Telefon Numaranız
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="05XX XXX XX XX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm disabled:opacity-60"
                  >
                    {submitting ? 'Gönderiliyor...' : 'E-postama Doğrulama Kodu Gönder'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleForgotVerify} className="space-y-3.5">
                  <div>
                    <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                      6 Haneli E-posta Kodu
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-center text-lg tracking-widest"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-accent text-xs font-semibold text-taam-charcoal mb-1">
                      Yeni Şifre (en az 8 karakter)
                    </label>
                    <input
                      type="password"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm disabled:opacity-60"
                  >
                    {submitting ? 'Güncelleniyor...' : 'Yeni Şifreyi Kaydet'}
                  </button>
                </form>
              )}
              <button
                type="button"
                onClick={() => setAuthScreen('login')}
                className="w-full text-center font-accent text-xs text-taam-gray hover:text-taam-charcoal"
              >
                ← Giriş ekranına dön
              </button>
            </div>
          )}
        </div>

        {/* Doküman okuma modalı */}
        {openDoc && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-white rounded-2xl p-6 max-h-[80vh] flex flex-col">
              <h2 className="font-display text-xl text-taam-charcoal mb-2">{openDoc.title}</h2>
              <div className="overflow-y-auto flex-1 font-accent text-xs text-taam-gray whitespace-pre-line leading-relaxed border-y border-taam-tile py-3">
                {openDoc.content}
              </div>
              <button
                type="button"
                onClick={() => setOpenDoc(null)}
                className="mt-4 py-2.5 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm"
              >
                Kapat
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const emp = me.employee;

  // ─── 2. ZORUNLU GEÇİCİ ŞİFRE DEĞİŞİMİ ────────────────────────────────────
  if (emp.must_change_password) {
    return (
      <div className="min-h-screen bg-taam-off-white flex items-center justify-center p-4">
        {helmetMeta}
        <div className="w-full max-w-md bg-white rounded-2xl border border-taam-tile p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-taam-blue">
            <KeyRound size={22} />
            <h1 className="font-display text-2xl text-taam-charcoal">Yeni Şifre Belirle</h1>
          </div>
          <p className="font-accent text-xs text-taam-gray">
            Yöneticiniz tarafından şifreniz sıfırlandı. Devam etmek için yeni şifrenizi belirlemelisiniz.
          </p>
          {errorMsg && <div className="bg-red-50 text-red-800 p-3 rounded-xl text-xs font-accent">{errorMsg}</div>}
          <form onSubmit={handleForcedPasswordChange} className="space-y-3">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Yöneticinin verdiği geçici şifre"
              className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile text-sm font-accent"
              required
            />
            <input
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Yeni şifreniz (en az 8 karakter)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile text-sm font-accent"
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm"
            >
              Şifreyi Güncelle ve Devam Et
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── 3. EKSİK E-POSTA TAMAMLAMA (Mevcut personel için) ───────────────────
  if (me.needsEmailUpdate) {
    return (
      <div className="min-h-screen bg-taam-off-white flex items-center justify-center p-4">
        {helmetMeta}
        <div className="w-full max-w-md bg-white rounded-2xl border border-taam-tile p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-taam-blue">
            <Mail size={22} />
            <h1 className="font-display text-2xl text-taam-charcoal">E-posta Adresi Gerekli</h1>
          </div>
          <p className="font-accent text-xs text-taam-gray">
            Şifre sıfırlama ve hesap güvenliği için e-posta adresinizi eklemeden devam edemezsiniz.
          </p>
          {errorMsg && <div className="bg-red-50 text-red-800 p-3 rounded-xl text-xs font-accent">{errorMsg}</div>}
          <form onSubmit={handleEmailComplete} className="space-y-3">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@eposta.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile text-sm font-accent"
              required
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm"
            >
              Kaydet ve Devam Et
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── 4. GÜNCELLENMİŞ KVKK / SÖZLEŞME ONAYI ──────────────────────────────
  if (me.pendingConsents && me.pendingConsents.length > 0) {
    return (
      <div className="min-h-screen bg-taam-off-white flex items-center justify-center p-4">
        {helmetMeta}
        <div className="w-full max-w-md bg-white rounded-2xl border border-taam-tile p-6 space-y-4">
          <h1 className="font-display text-2xl text-taam-charcoal">Güncel Metin Onayı</h1>
          <p className="font-accent text-xs text-taam-gray">
            Aydınlatma Metni veya Sözleşme güncellendi. Devam etmek için yeni sürümü onaylayın.
          </p>
          {errorMsg && <div className="bg-red-50 text-red-800 p-3 rounded-xl text-xs font-accent">{errorMsg}</div>}
          <form onSubmit={handleAcceptUpdatedConsents} className="space-y-3">
            {me.pendingConsents.map((doc) => {
              const k = `${doc.document_type}:${doc.version}`;
              return (
                <div key={k} className="p-3 rounded-xl bg-taam-off-white border border-taam-tile space-y-2">
                  <div className="font-accent font-semibold text-xs text-taam-charcoal">
                    {doc.title} (v{doc.version})
                  </div>
                  <div className="max-h-36 overflow-y-auto font-accent text-[11px] text-taam-gray whitespace-pre-line">
                    {doc.content}
                  </div>
                  <label className="flex items-center gap-2 text-xs font-accent text-taam-charcoal">
                    <input
                      type="checkbox"
                      checked={Boolean(acceptedMap[k])}
                      onChange={(e) => setAcceptedMap((prev) => ({ ...prev, [k]: e.target.checked }))}
                    />
                    Okudum ve onaylıyorum
                  </label>
                </div>
              );
            })}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-taam-blue text-white font-accent font-semibold text-sm"
            >
              Onayla ve Devam Et
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── 5. YÖNETİCİ ONAYI BEKLENİYOR (PENDING) ─────────────────────────────
  if (emp.status === 'pending') {
    return (
      <div className="min-h-screen bg-taam-off-white flex items-center justify-center p-4">
        {helmetMeta}
        <div className="w-full max-w-md bg-white rounded-2xl border border-taam-tile p-7 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <UserCheck size={28} />
          </div>
          <h1 className="font-display text-2xl text-taam-charcoal">Yönetici Onayı Bekleniyor</h1>
          <p className="font-accent text-sm text-taam-gray leading-relaxed">
            Merhaba <strong>{emp.full_name}</strong>, kaydınız alındı. Yöneticiniz hesabınızı onayladığında personel numaranız tanımlanacak ve QR ile giriş-çıkış yapabileceksiniz.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => void loadMe()}
              className="flex-1 py-2.5 rounded-xl bg-taam-blue text-white font-accent text-xs font-semibold"
            >
              Durumu Yenile
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-4 py-2.5 rounded-xl border border-taam-tile font-accent text-xs font-semibold text-taam-gray"
            >
              Çıkış
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── 6. AKTİF PERSONEL ANA EKRANI ────────────────────────────────────────
  const currentWeek = summaryData?.summary.currentWeek;
  const weekPct = currentWeek
    ? Math.min(100, Math.round((currentWeek.workedMinutes / Math.max(1, currentWeek.targetMinutes)) * 100))
    : 0;
  const weekRemainingMin = currentWeek
    ? Math.max(0, currentWeek.targetMinutes - currentWeek.workedMinutes)
    : 0;

  const todayInfo = summaryData?.today;
  const activeInMs = summaryData?.isClockedIn && summaryData.activeClockInIso
    ? new Date(summaryData.activeClockInIso).getTime()
    : null;
  const officialEndMs = todayInfo?.officialEndUtc
    ? new Date(todayInfo.officialEndUtc).getTime()
    : null;
  const autoCheckoutShiftH = summaryData?.autoCheckoutPolicy?.shiftHours ?? 8;
  const autoCheckoutGraceH = summaryData?.autoCheckoutPolicy?.graceHours ?? 5;
  const activeSchedule =
    scheduleTab === 'next' && summaryData?.nextWeekSchedule
      ? summaryData.nextWeekSchedule
      : summaryData?.weeklySchedule;

  return (
    <div className="min-h-screen bg-taam-off-white pb-12">
      {helmetMeta}

      {/* Üst Personel Bilgi Şeridi */}
      <header className="bg-taam-blue text-white px-4 pt-6 pb-8">
        <div className="max-w-lg mx-auto flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-accent text-white/70">
              {emp.personel_no && (
                <span className="bg-white/15 px-2 py-0.5 rounded font-semibold text-white">
                  {emp.personel_no}
                </span>
              )}
              {emp.position_name && <span>{emp.position_name}</span>}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl mt-1 leading-tight">{emp.full_name}</h1>
            {emp.shift && (
              <p className="font-accent text-xs text-white/75 mt-1">
                Vardiya: {emp.shift.name} • Haftalık Hedef: {emp.shift.weekly_target_hours} sa
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 font-accent text-xs font-semibold"
          >
            Çıkış
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 -mt-4 space-y-4">
        {/* Kameradan Otomatik QR İşleniyor */}
        {autoScanning && (
          <div className="rounded-2xl p-4 border border-taam-blue/25 bg-white shadow-sm flex items-center gap-3">
            <div className="w-5 h-5 border-2 border-taam-blue border-t-transparent rounded-full animate-spin flex-shrink-0" />
            <div className="font-accent text-sm font-semibold text-taam-charcoal">
              QR kodunuz işleniyor, lütfen bekleyin...
            </div>
          </div>
        )}

        {/* Sonuç Bildirimi */}
        {scanResult && (
          <div
            className={`rounded-2xl p-4 border flex items-start gap-3 shadow-sm ${
              scanResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {scanResult.ok ? (
              <CheckCircle2 size={22} className="text-emerald-600 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle size={22} className="text-red-600 flex-shrink-0 mt-0.5" />
            )}
            <div className="font-accent text-sm">
              <div className="font-bold">
                {scanResult.message}
                {scanResult.time ? ` — ${scanResult.time}` : ''}
              </div>
            </div>
          </div>
        )}

        {/* 2 Büyük GİRİŞ / ÇIKIŞ Butonu */}
        <section className="bg-white rounded-2xl border border-taam-tile p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between text-xs font-accent text-taam-gray">
            <span>
              Durum:{' '}
              <strong className={summaryData?.isClockedIn ? 'text-emerald-700' : 'text-taam-charcoal'}>
                {summaryData?.isClockedIn ? 'İçeride (Giriş Açık)' : 'Dışarıda'}
              </strong>
            </span>
            {summaryData?.lastActionTime && <span>Son işlem: {summaryData.lastActionTime}</span>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setScannerAction('in')}
              className="h-28 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] transition-all text-white flex flex-col items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <LogIn size={30} />
              <span className="font-display text-xl tracking-wide">GİRİŞ YAP</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setScannerAction('out')}
              className="h-28 rounded-2xl bg-taam-red hover:opacity-95 active:scale-[0.98] transition-all text-white flex flex-col items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              <LogOut size={30} />
              <span className="font-display text-xl tracking-wide">ÇIKIŞ YAP</span>
            </button>
          </div>
        </section>

        {/* Bugünün Mesai Bilgisi & Canlı Geri Sayım */}
        {todayInfo && (
          <section className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-taam-blue">
                <Timer size={20} />
                <h2 className="font-display text-xl text-taam-charcoal">Bugünün Mesaisi</h2>
              </div>
              <span
                className={`px-3 py-1 rounded-full font-accent text-xs font-bold ${
                  todayInfo.isOffDay
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-taam-blue/10 text-taam-blue'
                }`}
              >
                {todayInfo.isOffDay
                  ? 'İZİNLİ'
                  : todayInfo.startTime && todayInfo.endTime
                    ? `${todayInfo.shiftName} · ${todayInfo.startTime}–${todayInfo.endTime}`
                    : todayInfo.shiftName}
              </span>
            </div>

            {summaryData?.isClockedIn && activeInMs !== null ? (
              <LiveShiftCountdown
                activeInMs={activeInMs}
                officialEndMs={officialEndMs}
                firstInTime={todayInfo.firstInTime ?? summaryData.lastActionTime}
                endTime={todayInfo.endTime}
                lateMinutes={todayInfo.lateMinutes}
                autoCheckoutShiftH={autoCheckoutShiftH}
                autoCheckoutGraceH={autoCheckoutGraceH}
              />
            ) : (
              <div className="grid grid-cols-3 gap-2.5 text-center font-accent">
                <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
                  <div className="text-xs text-taam-gray">Giriş</div>
                  <div className="font-bold text-sm sm:text-base text-taam-charcoal mt-1">
                    {todayInfo.firstInTime ?? '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
                  <div className="text-xs text-taam-gray">Çıkış</div>
                  <div className="font-bold text-sm sm:text-base text-taam-charcoal mt-1">
                    {todayInfo.lastOutTime ?? '—'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
                  <div className="text-xs text-taam-gray">Çalışma</div>
                  <div className="font-bold text-sm sm:text-base text-taam-blue mt-1">
                    {todayInfo.workedMinutes > 0 ? formatMinutesAsHours(todayInfo.workedMinutes) : '0 sa'}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Haftalık Şift Programım (Mobil Odaklı Net Liste) */}
        {activeSchedule && (
          <section className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-taam-blue">
                <CalendarDays size={20} />
                <h2 className="font-display text-xl text-taam-charcoal">Haftalık Şiftim</h2>
              </div>
              <span className="font-accent text-xs font-semibold text-taam-gray">
                {formatShortTrDate(activeSchedule.weekStart)} – {formatShortTrDate(activeSchedule.weekEnd)}
              </span>
            </div>

            {/* Dokunmatik Geniş Sekme Geçişi */}
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-taam-tile bg-taam-off-white p-1 font-accent text-sm">
              <button
                type="button"
                onClick={() => setScheduleTab('current')}
                className={`min-h-[42px] px-3 py-2 rounded-lg font-semibold transition-colors ${
                  scheduleTab === 'current'
                    ? 'bg-taam-blue text-white shadow-xs'
                    : 'text-taam-charcoal/70 hover:text-taam-charcoal'
                }`}
              >
                Bu Hafta
              </button>
              <button
                type="button"
                onClick={() => setScheduleTab('next')}
                className={`min-h-[42px] px-3 py-2 rounded-lg font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                  scheduleTab === 'next'
                    ? 'bg-taam-blue text-white shadow-xs'
                    : 'text-taam-charcoal/70 hover:text-taam-charcoal'
                }`}
              >
                Gelecek Hafta
                {summaryData?.nextWeekSchedule?.hasSavedSchedule && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      scheduleTab === 'next' ? 'bg-emerald-300' : 'bg-emerald-500'
                    }`}
                  />
                )}
              </button>
            </div>

            {scheduleTab === 'next' && !activeSchedule.hasSavedSchedule ? (
              <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-6 text-center space-y-2">
                <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                  <CalendarDays size={22} />
                </div>
                <div className="font-accent font-bold text-base text-taam-charcoal">
                  Gelecek hafta şifti henüz belirlenmedi
                </div>
                <p className="font-accent text-xs sm:text-sm text-taam-gray leading-relaxed">
                  Yöneticiniz gelecek haftanın ({formatShortTrDate(activeSchedule.weekStart)} –{' '}
                  {formatShortTrDate(activeSchedule.weekEnd)}) şiftini oluşturduğunda burada otomatik olarak görünecektir.
                </p>
              </div>
            ) : (
              <div className="space-y-2 font-accent">
                {!activeSchedule.hasSavedSchedule && (
                  <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    Bu hafta için özel şift girilmemiş; varsayılan vardiyanız gösteriliyor.
                  </div>
                )}
                {activeSchedule.days.map((d) => {
                  const isMorning = !d.isOffDay && d.startTime && Number(d.startTime.slice(0, 2)) < 12;
                  const isEvening = !d.isOffDay && d.startTime && Number(d.startTime.slice(0, 2)) >= 12;
                  const badgeTone = d.isOffDay
                    ? 'bg-rose-100 text-rose-800 border-rose-200'
                    : isMorning
                      ? 'bg-amber-100 text-amber-900 border-amber-200'
                      : isEvening
                        ? 'bg-indigo-100 text-indigo-900 border-indigo-200'
                        : 'bg-emerald-100 text-emerald-900 border-emerald-200';
                  return (
                    <div
                      key={d.date}
                      className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-colors ${
                        d.isToday
                          ? 'bg-taam-blue/5 border-taam-blue ring-1 ring-taam-blue/30'
                          : 'bg-taam-off-white/60 border-taam-tile/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-taam-charcoal">
                              {FULL_DAY_NAME[d.dayLabel] ?? d.dayLabel}
                            </span>
                            {d.isToday && (
                              <span className="px-2 py-0.5 rounded-full bg-taam-blue text-white text-[10px] font-bold uppercase tracking-wide">
                                Bugün
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-taam-gray mt-0.5">
                            {formatShortTrDate(d.date)}
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span
                          className={`inline-block px-3 py-1 rounded-lg border text-xs sm:text-sm font-bold ${badgeTone}`}
                        >
                          {d.isOffDay ? 'İZİNLİ' : d.shiftName}
                        </span>
                        {!d.isOffDay && d.startTime && d.endTime && (
                          <div className="font-mono text-xs font-semibold text-taam-charcoal mt-1">
                            {d.startTime} – {d.endTime}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Haftalık İlerleme & Fazla Mesai Özeti */}
        {currentWeek && (
          <section className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-taam-blue">
                <Clock size={20} />
                <h2 className="font-display text-xl text-taam-charcoal">Bu Haftaki Mesai</h2>
              </div>
              <span className="font-accent text-xs font-semibold text-taam-gray">
                {formatShortTrDate(currentWeek.weekStartDate)} – {formatShortTrDate(currentWeek.weekEndDate)}
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs sm:text-sm font-accent text-taam-gray">
                <span>
                  Haftalık Hedef: <strong className="text-taam-charcoal">{formatMinutesAsHours(currentWeek.targetMinutes)}</strong>
                </span>
                <span className="font-semibold text-taam-blue">
                  {weekRemainingMin > 0
                    ? `Kalan: ${formatMinutesAsHours(weekRemainingMin)}`
                    : 'Hedef tamamlandı!'}
                </span>
              </div>
              <div className="w-full h-3.5 bg-taam-off-white rounded-full overflow-hidden border border-taam-tile">
                <div
                  className={`h-full transition-all duration-500 ${
                    currentWeek.overtimeMinutes > 0 ? 'bg-emerald-600' : 'bg-taam-blue'
                  }`}
                  style={{ width: `${weekPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center font-accent">
              <div className="col-span-2 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between px-4">
                <span className="text-sm text-emerald-900 font-semibold">Haftalık Fazla Mesai</span>
                <span className="font-bold text-lg text-emerald-700">
                  {formatMinutesAsHours(currentWeek.overtimeMinutes)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
                <div className="text-xs text-taam-gray">Toplam Çalışma</div>
                <div className="font-bold text-base text-taam-charcoal mt-1">
                  {formatMinutesAsHours(currentWeek.workedMinutes)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-taam-off-white border border-taam-tile/60">
                <div className="text-xs text-taam-gray">Geç Kalma</div>
                <div className="font-bold text-base text-amber-700 mt-1">
                  {currentWeek.lateDays} gün ({currentWeek.totalLateMinutes} dk)
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Aylık Giriş-Çıkış Listesi */}
        <section className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-taam-blue">
              <Calendar size={20} />
              <h2 className="font-display text-xl text-taam-charcoal">Aylık Kayıtlar</h2>
            </div>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 rounded-xl border border-taam-tile font-accent text-sm text-taam-charcoal"
              aria-label="Ay seçin"
            />
          </div>

          {summaryData && (
            <div className="grid grid-cols-2 gap-2.5 text-xs sm:text-sm font-accent bg-taam-off-white p-3.5 rounded-xl border border-taam-tile/60">
              <div>
                <div className="text-taam-gray text-xs">Aylık Toplam</div>
                <strong className="text-sm text-taam-charcoal">
                  {formatMinutesAsHours(summaryData.summary.totalWorkedMinutes)}
                </strong>
              </div>
              <div>
                <div className="text-taam-gray text-xs">Ekstra Mesai</div>
                <strong className="text-sm text-emerald-700">
                  {formatMinutesAsHours(summaryData.summary.overtimeMinutes)}
                </strong>
              </div>
              <div>
                <div className="text-taam-gray text-xs">Geç Kalma</div>
                <strong className="text-sm text-amber-700">
                  {summaryData.summary.lateDays} gün ({summaryData.summary.totalLateMinutes} dk)
                </strong>
              </div>
              <div>
                <div className="text-taam-gray text-xs">Eksik Çıkış</div>
                <strong className="text-sm text-taam-charcoal">
                  {summaryData.summary.missingOutCount}
                </strong>
              </div>
            </div>
          )}

          <div className="divide-y divide-taam-tile text-sm font-accent">
            {!summaryData || summaryData.summary.dailyRows.length === 0 ? (
              <p className="py-6 text-center text-taam-gray">Bu ay için kayıt bulunmuyor.</p>
            ) : (
              summaryData.summary.dailyRows.map((row) => (
                <div key={row.dateIstanbul} className="py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-taam-charcoal">{row.dateIstanbul}</div>
                    <div className="text-xs sm:text-sm text-taam-gray mt-0.5">
                      Giriş: <strong className="text-taam-charcoal">{row.firstInTime ?? '-'}</strong> · Çıkış:{' '}
                      <strong className="text-taam-charcoal">
                        {row.lastOutTime ?? (row.isMissingOut ? 'Çıkış yok' : '-')}
                      </strong>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-bold text-sm sm:text-base text-taam-charcoal">
                      {formatMinutesAsHours(row.workedMinutes)}
                    </div>
                    {row.lateMinutes > 0 && (
                      <div className="text-amber-700 text-xs font-semibold">+{row.lateMinutes} dk geç</div>
                    )}
                    {row.isMissingOut && (
                      <div className="text-red-600 text-xs font-semibold">Eksik çıkış</div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Bilgilendirme Notu & Hesabı Sil */}
        <div className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3">
          <p className="font-accent text-[11px] text-taam-gray leading-relaxed">
            <strong>Bilgilendirme:</strong> Bu ekrandaki mesai ve fazla çalışma hesaplamaları yalnızca bilgilendirme ve takip amaçlıdır; resmi bordro hesabı yerine geçmez.
          </p>
          <button
            type="button"
            onClick={() => {
              setShowDeleteModal(true);
              setErrorMsg('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-accent font-semibold text-red-600 hover:underline"
          >
            <Trash2 size={14} /> Hesabımı Kalıcı Olarak Sil
          </button>
        </div>
      </main>

      {/* QR Tarayıcı (Lazy-loaded — yalnızca açıldığında yüklenir) */}
      {scannerAction && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center">
              <div className="w-9 h-9 border-4 border-white/30 border-t-white rounded-full animate-spin" />
            </div>
          }
        >
          <QrScanner
            actionLabel={scannerAction === 'in' ? 'GİRİŞ YAP' : 'ÇIKIŞ YAP'}
            onDetected={(data) => void handleQrDetected(data)}
            onClose={() => setScannerAction(null)}
          />
        </Suspense>
      )}

      {/* Hesabı Sil Onay Modalı */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-red-600">
              <ShieldAlert size={22} />
              <h2 className="font-display text-2xl text-taam-charcoal">Hesabı Kalıcı Olarak Sil</h2>
            </div>
            <p className="font-accent text-xs text-taam-gray leading-relaxed">
              Bu işlem <strong>geri alınamaz</strong>. Ad-soyad, telefon, e-posta, şifre, oturum ve onay kayıtlarınız kalıcı olarak silinir. Mesai kayıtları yasal saklama ayarına göre anonimleştirilir veya silinir.
            </p>
            {errorMsg && <div className="bg-red-50 text-red-800 p-3 rounded-xl text-xs font-accent">{errorMsg}</div>}
            <form onSubmit={handleDeleteAccount} className="space-y-3">
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Onay için mevcut şifrenizi girin"
                className="w-full px-3.5 py-2.5 rounded-xl border border-taam-tile font-accent text-sm"
                required
              />
              <label className="flex items-start gap-2 text-xs font-accent text-taam-charcoal">
                <input
                  type="checkbox"
                  checked={deleteConfirmed}
                  onChange={(e) => setDeleteConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                Bu işlemin geri alınamayacağını anladım ve hesabımı silmek istiyorum.
              </label>
              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-taam-tile font-accent text-xs font-semibold"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={!deleteConfirmed || submitting}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-accent text-xs font-semibold disabled:opacity-50"
                >
                  {submitting ? 'Siliniyor...' : 'Kalıcı Olarak Sil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

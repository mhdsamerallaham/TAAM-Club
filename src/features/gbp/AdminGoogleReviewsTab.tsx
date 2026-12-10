import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  History,
  Link2,
  Pause,
  Play,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  ShieldAlert,
  Sparkles,
  Star,
  Unlink,
  X,
} from 'lucide-react';
import { gbpAdminFetch } from './api';

interface GbpSettingsDto {
  daily_limit: number;
  auto_send_min_stars: number;
  dry_run: boolean;
  is_paused: boolean;
  use_mock: boolean;
  reply_to_star_only: boolean;
  lookback_days: number;
  sort_order: 'newest' | 'rating_desc' | 'rating_asc';
  retention_days: number;
  reply_provider: 'gemini' | 'claude';
  brand_name: string;
  brand_intro: string;
  brand_tone: string;
  signature: string;
  contact_whatsapp: string;
  contact_email: string;
  allow_complimentary_invite: boolean;
  use_reviewer_first_name: boolean;
  languages: ('tr' | 'en' | 'ar')[];
  forbidden_phrases: string[];
  example_replies: string[];
}

interface GbpOAuthDto {
  status: 'disconnected' | 'connected' | 'expired' | 'error';
  connected_email: string | null;
  account_id: string | null;
  location_id: string | null;
  location_title: string | null;
  token_expires_at: string | null;
  last_error: string | null;
}

interface GbpReplyRow {
  id: string;
  review_id: string;
  star_rating: number;
  detected_lang: string;
  reviewer_first_name: string | null;
  comment_excerpt: string | null;
  generated_reply: string | null;
  status: 'draft' | 'approved' | 'sent' | 'rejected' | 'error' | 'needs_review';
  mode: 'auto' | 'manual' | 'dry_run';
  sent_at: string | null;
  google_reply_state: string | null;
  policy_violation: string | null;
  provider: string | null;
  model: string | null;
  latency_ms: number | null;
  error_message: string | null;
  created_at: string;
}

interface GbpRunLogDto {
  id: string;
  trigger_source: 'cron' | 'manual';
  triggered_by: string;
  dry_run: boolean;
  used_mock: boolean;
  processed_count: number;
  sent_count: number;
  draft_count: number;
  needs_review_count: number;
  error_count: number;
  status: string;
  summary_message: string | null;
  started_at: string;
}

interface GbpOverviewResponse {
  todayIstanbul: string;
  dailyUsed: number;
  settings: GbpSettingsDto;
  oauth: GbpOAuthDto;
  replies: GbpReplyRow[];
  stats: {
    total: number;
    sent: number;
    draft: number;
    needsReview: number;
    error: number;
  };
  runLogs: GbpRunLogDto[];
  auditLogs: {
    id: string;
    actor_type: string;
    actor_id: string;
    action: string;
    target_id: string | null;
    created_at: string;
  }[];
  envReady: {
    googleOauthConfigured: boolean;
    encryptionKeyConfigured: boolean;
    geminiConfigured: boolean;
    claudeConfigured: boolean;
  };
}

type GbpSubTab = 'drafts' | 'history' | 'settings' | 'connection';

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  sent: { label: 'Gönderildi', cls: 'bg-emerald-100 text-emerald-800' },
  approved: { label: 'Onaylandı (Dry-Run)', cls: 'bg-blue-100 text-blue-800' },
  draft: { label: 'Taslak', cls: 'bg-amber-100 text-amber-800' },
  needs_review: { label: 'İnceleme Gerekli', cls: 'bg-rose-100 text-rose-800' },
  rejected: { label: 'Reddedildi', cls: 'bg-gray-200 text-gray-700' },
  error: { label: 'Hata', cls: 'bg-red-100 text-red-800' },
};

export default function AdminGoogleReviewsTab() {
  const [subTab, setSubTab] = useState<GbpSubTab>('history');
  const [data, setData] = useState<GbpOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [running, setRunning] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Filtreler
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Taslak düzenleme metinleri
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  // Ayar formu
  const [form, setForm] = useState<GbpSettingsDto | null>(null);
  const [forbiddenText, setForbiddenText] = useState('');

  // Konum listesi
  const [locationsData, setLocationsData] = useState<
    {
      accountId: string;
      accountName: string;
      locations: { locationId: string; title: string; address?: string }[];
    }[]
  >([]);
  const [loadingLocations, setLoadingLocations] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 4500);
  }, []);

  const loadOverview = useCallback(async () => {
    setError('');
    try {
      const res = await gbpAdminFetch<GbpOverviewResponse>('/api/gbp/admin?action=overview');
      setData(res);
      setForm(res.settings);
      setForbiddenText((res.settings.forbidden_phrases || []).join(', '));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Yorumlar verisi yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    gbpAdminFetch<GbpOverviewResponse>('/api/gbp/admin?action=overview')
      .then((res) => {
        if (!active) return;
        setData(res);
        setForm(res.settings);
        setForbiddenText((res.settings.forbidden_phrases || []).join(', '));
        setError('');
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Google Yorumlar verisi yüklenemedi.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const draftRows = useMemo(
    () => (data?.replies ?? []).filter((r) => r.status === 'draft' || r.status === 'needs_review'),
    [data],
  );

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data?.replies ?? []).filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.reviewer_first_name || ''} ${r.comment_excerpt || ''} ${r.generated_reply || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, statusFilter, searchQuery]);

  async function handleRunNow() {
    setRunning(true);
    setError('');
    try {
      const res = await gbpAdminFetch<{ ok: boolean; summary: { summaryMessage: string } }>(
        '/api/gbp/admin?action=run-now',
        { method: 'POST', body: {} },
      );
      showToast(res.summary.summaryMessage);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bot çalıştırılamadı.');
    } finally {
      setRunning(false);
    }
  }

  async function handleTogglePause() {
    if (!data) return;
    try {
      const next = !data.settings.is_paused;
      await gbpAdminFetch('/api/gbp/admin?action=toggle-pause', {
        method: 'POST',
        body: { is_paused: next },
      });
      showToast(next ? 'Bot duraklatıldı (Kill Switch aktif).' : 'Bot tekrar etkinleştirildi.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Durum değiştirilemedi.');
    }
  }

  async function handleConnectGoogle() {
    setError('');
    try {
      const res = await gbpAdminFetch<{ authUrl: string }>('/api/gbp/oauth?action=start');
      window.location.href = res.authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google OAuth başlatılamadı.');
    }
  }

  async function handleDisconnectGoogle() {
    if (!window.confirm('Google Business Profile bağlantısını kaldırmak istiyor musunuz?')) return;
    try {
      await gbpAdminFetch('/api/gbp/admin?action=disconnect', { method: 'POST', body: {} });
      showToast('Google bağlantısı kaldırıldı.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bağlantı kaldırılamadı.');
    }
  }

  async function handleLoadLocations() {
    setLoadingLocations(true);
    setError('');
    try {
      const mockFlag = data?.settings.use_mock ? '&mock=1' : '';
      const res = await gbpAdminFetch<{
        accounts: {
          accountId: string;
          accountName: string;
          locations: { locationId: string; title: string; address?: string }[];
        }[];
      }>(`/api/gbp/oauth?action=locations${mockFlag}`);
      setLocationsData(res.accounts);
      if (res.accounts.length === 0) {
        showToast('Hesapta doğrulanmış işletme konumu bulunamadı.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Konumlar listelenemedi.');
    } finally {
      setLoadingLocations(false);
    }
  }

  async function handleSelectLocation(accountId: string, locationId: string, locationTitle: string) {
    try {
      await gbpAdminFetch('/api/gbp/admin?action=select-location', {
        method: 'POST',
        body: { accountId, locationId, locationTitle },
      });
      showToast(`Konum seçildi: ${locationTitle}`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Konum kaydedilemedi.');
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSavingSettings(true);
    setError('');
    try {
      const forbidden_phrases = forbiddenText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await gbpAdminFetch('/api/gbp/admin?action=save-settings', {
        method: 'POST',
        body: { ...form, forbidden_phrases },
      });
      showToast('Google Yorumlar bot ayarları kaydedildi.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ayarlar kaydedilemedi.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleApproveSend(row: GbpReplyRow) {
    const replyText = (draftEdits[row.id] ?? row.generated_reply ?? '').trim();
    setBusyRowId(row.id);
    setError('');
    try {
      const res = await gbpAdminFetch<{ ok: boolean; dryRun?: boolean }>(
        '/api/gbp/admin?action=approve-send',
        { method: 'POST', body: { id: row.id, replyText } },
      );
      showToast(
        res.dryRun
          ? 'Taslak onaylandı (DRY-RUN açık olduğu için Google\'a gönderilmedi).'
          : 'Cevap Google\'a gönderildi!',
      );
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cevap gönderilemedi.');
    } finally {
      setBusyRowId(null);
    }
  }

  async function handleRegenerate(row: GbpReplyRow) {
    setBusyRowId(row.id);
    setError('');
    try {
      const res = await gbpAdminFetch<{ ok: boolean; reply: string }>(
        '/api/gbp/admin?action=regenerate',
        { method: 'POST', body: { id: row.id } },
      );
      setDraftEdits((prev) => ({ ...prev, [row.id]: res.reply }));
      showToast('Yeni cevap üretildi.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cevap yeniden üretilemedi.');
    } finally {
      setBusyRowId(null);
    }
  }

  async function handleReject(row: GbpReplyRow) {
    setBusyRowId(row.id);
    try {
      await gbpAdminFetch('/api/gbp/admin?action=reject', {
        method: 'POST',
        body: { id: row.id },
      });
      showToast('Taslak reddedildi.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'İşlem başarısız.');
    } finally {
      setBusyRowId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Üst Başlık & Hızlı Kontroller */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl sm:text-2xl text-taam-charcoal">
            Google Yorumlar Otomatik Cevap Botu
          </h2>
          <p className="font-accent text-xs text-taam-gray">
            Resmî Google Business Profile API ile günlük en fazla {data?.settings.daily_limit ?? 10} cevapsız yoruma kişiselleştirilmiş cevap.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 font-accent text-xs">
          <button
            type="button"
            onClick={() => void handleRunNow()}
            disabled={running || loading || !data}
            className="px-3.5 py-2.5 sm:py-2 rounded-xl bg-taam-blue text-white font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95 disabled:opacity-50"
          >
            <Sparkles size={14} /> {running ? 'Çalışıyor...' : 'Şimdi Çalıştır'}
          </button>
          <button
            type="button"
            onClick={() => void handleTogglePause()}
            disabled={!data}
            className={`px-3.5 py-2.5 sm:py-2 rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 border ${
              data?.settings.is_paused
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-amber-50 text-amber-900 border-amber-300'
            }`}
          >
            {data?.settings.is_paused ? (
              <>
                <Play size={14} /> Botu Başlat
              </>
            ) : (
              <>
                <Pause size={14} /> Duraklat
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => void loadOverview()}
            className="px-3 py-2 rounded-xl border border-taam-tile bg-white text-taam-gray hover:text-taam-charcoal inline-flex items-center justify-center gap-1.5"
            aria-label="Yenile"
          >
            <RefreshCw size={14} /> <span className="sm:hidden">Yenile</span>
          </button>
        </div>
      </div>

      {/* Token Süresi Doldu / Bağlantı Uyarısı */}
      {data?.oauth.status === 'expired' && (
        <div className="bg-red-50 border border-red-300 text-red-900 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 font-accent text-xs">
          <div className="flex items-start gap-2.5">
            <ShieldAlert size={18} className="text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Google OAuth Token Süresi Doldu!</div>
              <div>
                Bot yeni yorumlara cevap gönderemez. Lütfen Google hesabını yeniden bağlayın ve OAuth uygulamanızı Production moduna alın.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleConnectGoogle()}
            className="px-3.5 py-2 rounded-xl bg-red-600 text-white font-semibold"
          >
            Yeniden Bağla
          </button>
        </div>
      )}

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3 text-xs font-accent">
          {toast}
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs font-accent">
          {error}
        </div>
      )}

      {/* Özet Durum Kartları */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-accent">
          <div className="bg-white rounded-2xl border border-taam-tile p-4">
            <div className="text-xs text-taam-gray">Bugünkü Kota ({data.todayIstanbul})</div>
            <div className="font-display text-2xl text-taam-blue mt-1">
              {data.dailyUsed} / {data.settings.daily_limit}
            </div>
            <div className="text-[11px] text-taam-gray mt-0.5">
              {data.settings.is_paused ? 'Duraklatıldı' : data.settings.dry_run ? 'DRY-RUN (Test)' : 'Canlı Mod'}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-taam-tile p-4">
            <div className="text-xs text-taam-gray">Google Bağlantısı</div>
            <div className="font-bold text-sm text-taam-charcoal mt-1.5">
              {data.settings.use_mock
                ? 'Mock (Sahte Test Modu)'
                : data.oauth.status === 'connected'
                  ? 'Bağlı'
                  : 'Bağlantı Bekleniyor'}
            </div>
            <div className="text-[11px] text-taam-gray mt-0.5 truncate">
              {data.oauth.location_title || data.oauth.connected_email || 'Konum seçilmedi'}
            </div>
          </div>

          <div className="bg-emerald-50/70 rounded-2xl border border-emerald-200 p-4">
            <div className="text-xs text-emerald-800 font-semibold">Gönderilen Cevaplar</div>
            <div className="font-display text-2xl text-emerald-700 mt-1">{data.stats.sent}</div>
            <div className="text-[11px] text-emerald-800/80 mt-0.5">Toplam kayıt: {data.stats.total}</div>
          </div>

          <div className="bg-white rounded-2xl border border-taam-tile p-4">
            <div className="text-xs text-taam-gray">Onay / İnceleme Bekleyen</div>
            <div className="font-display text-2xl text-amber-700 mt-1">
              {data.stats.draft + data.stats.needsReview}
            </div>
            <div className="text-[11px] text-taam-gray mt-0.5">
              {data.stats.draft} taslak · {data.stats.needsReview} inceleme
            </div>
          </div>
        </div>
      )}

      {/* Alt Sekmeler */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-taam-tile font-accent text-xs">
        {[
          { id: 'history', label: `Geçmiş (${data?.stats.total ?? 0})`, icon: History },
          {
            id: 'drafts',
            label: `Taslaklar & İnceleme (${draftRows.length})`,
            icon: AlertTriangle,
          },
          { id: 'settings', label: 'Bot & Marka Ayarları', icon: Settings },
          { id: 'connection', label: 'Google Bağlantı & Loglar', icon: Link2 },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as GbpSubTab)}
              className={`px-3.5 py-2.5 rounded-xl font-semibold inline-flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 transition-colors ${
                subTab === item.id
                  ? 'bg-taam-blue text-white'
                  : 'bg-white border border-taam-tile text-taam-gray hover:text-taam-charcoal'
              }`}
            >
              <Icon size={14} /> {item.label}
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-24 bg-white rounded-2xl border border-taam-tile" />
          <div className="h-40 bg-white rounded-2xl border border-taam-tile" />
        </div>
      ) : !data ? null : (
        <>
          {/* ─── 1. TASLAKLAR & İNCELEME GEREKENLER ─── */}
          {subTab === 'drafts' && (
            <div className="space-y-3">
              {draftRows.length === 0 ? (
                <div className="bg-white rounded-2xl border border-taam-tile p-8 text-center font-accent text-xs text-taam-gray">
                  Onay veya inceleme bekleyen taslak bulunmuyor.
                </div>
              ) : (
                draftRows.map((row) => {
                  const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.draft;
                  const currentText = draftEdits[row.id] ?? row.generated_reply ?? '';
                  const isBusy = busyRowId === row.id;
                  return (
                    <div
                      key={row.id}
                      className="bg-white rounded-2xl border border-taam-tile p-4 space-y-3 font-accent text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                            <Star size={14} className="fill-amber-400" /> {row.star_rating}
                          </span>
                          <strong className="text-taam-charcoal">
                            {row.reviewer_first_name || 'Misafir'}
                          </strong>
                          <span className="px-2 py-0.5 rounded bg-taam-off-white text-[10px] uppercase font-bold">
                            {row.detected_lang}
                          </span>
                        </div>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-taam-off-white text-taam-charcoal/90 leading-relaxed">
                        {row.comment_excerpt || <em className="text-taam-gray">(Metinsiz, sadece yıldız puanı)</em>}
                      </div>

                      {row.error_message && (
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                          {row.error_message}
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] text-taam-gray font-semibold mb-1">
                          Üretilen Cevap (Düzenleyebilirsiniz):
                        </label>
                        <textarea
                          rows={3}
                          value={currentText}
                          onChange={(e) =>
                            setDraftEdits((prev) => ({ ...prev, [row.id]: e.target.value }))
                          }
                          className="w-full p-3 rounded-xl border border-taam-tile text-xs leading-relaxed"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleApproveSend(row)}
                          className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <Send size={13} /> Onayla ve Gönder
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRegenerate(row)}
                          className="px-3.5 py-2 rounded-xl border border-taam-tile bg-white text-taam-charcoal font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <RefreshCw size={13} /> Yeniden Üret
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleReject(row)}
                          className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <X size={13} /> Reddet
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ─── 2. GEÇMİŞ & TÜM KAYITLAR ─── */}
          {subTab === 'history' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 bg-white p-3.5 rounded-2xl border border-taam-tile font-accent text-xs">
                <div className="relative flex-1 min-w-[200px]">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-taam-gray" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="İsim, yorum veya cevap içinde ara..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-taam-tile bg-white"
                >
                  <option value="all">Tüm Durumlar</option>
                  <option value="sent">Gönderildi</option>
                  <option value="draft">Taslak</option>
                  <option value="needs_review">İnceleme Gerekli</option>
                  <option value="approved">Onaylandı (Dry-Run)</option>
                  <option value="rejected">Reddedildi</option>
                  <option value="error">Hata</option>
                </select>
              </div>

              {filteredHistory.length === 0 ? (
                <div className="bg-white rounded-2xl border border-taam-tile p-8 text-center font-accent text-xs text-taam-gray">
                  Henüz kayıtlı yorum cevabı yok. Test etmek için yukarıdaki <strong>&ldquo;Şimdi Çalıştır&rdquo;</strong> butonuna basabilirsiniz.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredHistory.map((row) => {
                    const badge = STATUS_BADGE[row.status] ?? STATUS_BADGE.draft;
                    return (
                      <div
                        key={row.id}
                        className="bg-white rounded-2xl border border-taam-tile p-4 space-y-2 font-accent text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                              <Star size={14} className="fill-amber-400" /> {row.star_rating}
                            </span>
                            <strong className="text-taam-charcoal">
                              {row.reviewer_first_name || 'Misafir'}
                            </strong>
                            <span className="px-1.5 py-0.5 rounded bg-taam-off-white text-[10px] uppercase font-bold">
                              {row.detected_lang}
                            </span>
                            <span className="text-taam-gray text-[11px]">
                              {row.created_at.slice(0, 16).replace('T', ' ')}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {row.google_reply_state && (
                              <span className="px-2 py-0.5 rounded-full bg-taam-off-white text-taam-gray text-[10px] font-semibold">
                                Google: {row.google_reply_state}
                              </span>
                            )}
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                        </div>

                        <div className="text-taam-gray bg-taam-off-white/70 rounded-xl p-2.5">
                          <strong className="text-taam-charcoal">Yorum:</strong>{' '}
                          {row.comment_excerpt || '(Metinsiz puan)'}
                        </div>

                        {row.generated_reply && (
                          <div className="text-taam-charcoal bg-emerald-50/50 border border-emerald-200/60 rounded-xl p-2.5">
                            <strong className="text-emerald-800">Bot Cevabı:</strong> {row.generated_reply}
                          </div>
                        )}

                        {row.error_message && (
                          <div className="text-rose-700 text-[11px]">{row.error_message}</div>
                        )}
                        {row.policy_violation && (
                          <div className="text-red-700 text-[11px] font-semibold">
                            Google Moderasyon Uyarısı: {row.policy_violation}
                          </div>
                        )}

                        <div className="text-[10px] text-taam-gray flex flex-wrap gap-3">
                          <span>Mod: {row.mode}</span>
                          {row.provider && <span>AI: {row.provider} ({row.model})</span>}
                          {row.latency_ms !== null && <span>Süre: {row.latency_ms} ms</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── 3. AYARLAR & MARKA ─── */}
          {subTab === 'settings' && form && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-white rounded-2xl border border-taam-tile p-5 space-y-5 font-accent text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">
                    Günlük Limit (Maks. Yorum / Gün)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={form.daily_limit}
                    onChange={(e) => setForm({ ...form, daily_limit: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">
                    Otomatik Gönderim Yıldız Eşiği
                  </label>
                  <select
                    value={form.auto_send_min_stars}
                    onChange={(e) => setForm({ ...form, auto_send_min_stars: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile bg-white"
                  >
                    <option value={1}>1–5 Yıldız (Tümü Otomatik)</option>
                    <option value={4}>4–5 Yıldız Otomatik, 1–3 Taslak</option>
                    <option value={5}>Sadece 5 Yıldız Otomatik</option>
                    <option value={6}>Tümü Taslak (Manuel Onay)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">
                    AI Cevap Sağlayıcısı
                  </label>
                  <select
                    value={form.reply_provider}
                    onChange={(e) =>
                      setForm({ ...form, reply_provider: e.target.value as 'gemini' | 'claude' })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile bg-white"
                  >
                    <option value="gemini">Gemini API (Ücretsiz Katman)</option>
                    <option value="claude">Claude API (Anthropic)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">
                    Geriye Bakış Süresi (Gün)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={form.lookback_days}
                    onChange={(e) => setForm({ ...form, lookback_days: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">Sıralama</label>
                  <select
                    value={form.sort_order}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sort_order: e.target.value as 'newest' | 'rating_desc' | 'rating_asc',
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile bg-white"
                  >
                    <option value="newest">Yeniden Eskiye</option>
                    <option value="rating_desc">Yüksek Puandan Düşüğe</option>
                    <option value="rating_asc">Düşük Puandan Yükseğe</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">
                    Resmî WhatsApp İletişim
                  </label>
                  <input
                    type="text"
                    value={form.contact_whatsapp}
                    onChange={(e) => setForm({ ...form, contact_whatsapp: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-taam-charcoal mb-1">İmza</label>
                  <input
                    type="text"
                    value={form.signature}
                    onChange={(e) => setForm({ ...form, signature: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-taam-charcoal mb-1">Marka Tonu</label>
                  <input
                    type="text"
                    value={form.brand_tone}
                    onChange={(e) => setForm({ ...form, brand_tone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-semibold text-taam-charcoal mb-1">
                    Yasak İfadeler (virgülle ayırın)
                  </label>
                  <input
                    type="text"
                    value={forbiddenText}
                    onChange={(e) => setForbiddenText(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-taam-tile"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-taam-tile">
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-taam-off-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.dry_run}
                    onChange={(e) => setForm({ ...form, dry_run: e.target.checked })}
                  />
                  <span>
                    <strong>DRY-RUN (Test Modu):</strong> Gönderme, sadece taslak üret
                  </span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-taam-off-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.use_mock}
                    onChange={(e) => setForm({ ...form, use_mock: e.target.checked })}
                  />
                  <span>
                    <strong>Mock Adaptör:</strong> API onayı öncesi sahte yorumlarla test et
                  </span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-taam-off-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_complimentary_invite}
                    onChange={(e) =>
                      setForm({ ...form, allow_complimentary_invite: e.target.checked })
                    }
                  />
                  <span>Şikayetlerde ikramla tekrar ağırlamaya davet et</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-taam-off-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.reply_to_star_only}
                    onChange={(e) => setForm({ ...form, reply_to_star_only: e.target.checked })}
                  />
                  <span>Metinsiz (sadece yıldızlı) yorumlara kısa teşekkür ver</span>
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-taam-off-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.use_reviewer_first_name}
                    onChange={(e) =>
                      setForm({ ...form, use_reviewer_first_name: e.target.checked })
                    }
                  />
                  <span>Yorumcuya yalnızca ilk adıyla hitap et</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-5 py-2.5 rounded-xl bg-taam-blue text-white font-semibold inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Save size={14} /> {savingSettings ? 'Kaydediliyor...' : 'Ayarları Kaydet'}
              </button>
            </form>
          )}

          {/* ─── 4. GOOGLE BAĞLANTISI & LOGLAR ─── */}
          {subTab === 'connection' && (
            <div className="space-y-4 font-accent text-xs">
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg text-taam-charcoal">
                      Google Business Profile OAuth Bağlantısı
                    </h3>
                    <p className="text-taam-gray mt-0.5">
                      Durum: <strong>{data.oauth.status}</strong>
                      {data.oauth.connected_email ? ` · ${data.oauth.connected_email}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleConnectGoogle()}
                      className="px-4 py-2 rounded-xl bg-taam-blue text-white font-semibold inline-flex items-center gap-1.5"
                    >
                      <Link2 size={14} />
                      {data.oauth.status === 'connected' ? 'Yeniden Bağla' : 'Google ile Bağla'}
                    </button>
                    {data.oauth.status === 'connected' && (
                      <button
                        type="button"
                        onClick={() => void handleDisconnectGoogle()}
                        className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 font-semibold inline-flex items-center gap-1.5"
                      >
                        <Unlink size={14} /> Bağlantıyı Kes
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleLoadLocations()}
                      disabled={loadingLocations}
                      className="px-3.5 py-2 rounded-xl border border-taam-tile bg-taam-off-white text-taam-charcoal font-semibold"
                    >
                      {loadingLocations ? 'Listeleniyor...' : 'İşletme Konumlarını Listele'}
                    </button>
                  </div>
                </div>

                {/* Ortam Değişkenleri Hazırlık Özeti */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-taam-tile">
                  {[
                    { label: 'Google OAuth Env', ok: data.envReady.googleOauthConfigured },
                    { label: 'AES Şifreleme Anahtarı', ok: data.envReady.encryptionKeyConfigured },
                    { label: 'Gemini API Key', ok: data.envReady.geminiConfigured },
                    { label: 'Claude API Key', ok: data.envReady.claudeConfigured },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 ${
                        item.ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-gray-50 border-gray-200 text-gray-500'
                      }`}
                    >
                      {item.ok ? <Check size={13} /> : <X size={13} />} {item.label}
                    </div>
                  ))}
                </div>

                {locationsData.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-taam-tile">
                    <div className="font-semibold text-taam-charcoal">İşletme Konumu Seçin:</div>
                    {locationsData.map((acc) => (
                      <div key={acc.accountId} className="space-y-1.5">
                        <div className="text-[11px] text-taam-gray font-semibold">
                          Hesap: {acc.accountName} ({acc.accountId})
                        </div>
                        {acc.locations.map((loc) => (
                          <div
                            key={loc.locationId}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-taam-off-white border border-taam-tile"
                          >
                            <div>
                              <div className="font-bold text-taam-charcoal">{loc.title}</div>
                              <div className="text-[11px] text-taam-gray">
                                ID: {loc.locationId} {loc.address ? `· ${loc.address}` : ''}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleSelectLocation(acc.accountId, loc.locationId, loc.title)
                              }
                              className="px-3 py-1.5 rounded-lg bg-taam-blue text-white font-semibold"
                            >
                              Seç
                            </button>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Son Çalıştırma Logları */}
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-2">
                <h3 className="font-display text-lg text-taam-charcoal">Son Bot Çalıştırmaları</h3>
                <div className="divide-y divide-taam-tile max-h-60 overflow-y-auto">
                  {data.runLogs.length === 0 ? (
                    <div className="py-4 text-taam-gray">Henüz bot çalıştırılmadı.</div>
                  ) : (
                    data.runLogs.map((rl) => (
                      <div key={rl.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                        <div>
                          <span className="font-bold text-taam-charcoal">
                            [{rl.trigger_source.toUpperCase()}] {rl.status}
                          </span>{' '}
                          · {rl.summary_message}
                        </div>
                        <span className="text-taam-gray whitespace-nowrap">
                          {rl.started_at.slice(0, 16).replace('T', ' ')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Denetim Kayıtları */}
              <div className="bg-white rounded-2xl border border-taam-tile p-5 space-y-2">
                <h3 className="font-display text-lg text-taam-charcoal">Denetim Kayıtları (Audit Log)</h3>
                <div className="divide-y divide-taam-tile max-h-52 overflow-y-auto">
                  {data.auditLogs.map((al) => (
                    <div key={al.id} className="py-2 flex justify-between gap-2">
                      <span>
                        <strong>{al.action}</strong> · {al.actor_type}:{al.actor_id}
                      </span>
                      <span className="text-taam-gray whitespace-nowrap">
                        {al.created_at.slice(0, 16).replace('T', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

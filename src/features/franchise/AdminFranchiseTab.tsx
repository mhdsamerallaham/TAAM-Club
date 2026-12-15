import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

type FranchiseStatus = 'new' | 'contacted' | 'in_review' | 'approved' | 'rejected';

interface FranchiseApplication {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string | null;
  city: string;
  district: string;
  status: FranchiseStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_META: Record<FranchiseStatus, { label: string; badge: string }> = {
  new: { label: 'Yeni', badge: 'bg-blue-100 text-blue-800 border-blue-200' },
  contacted: { label: 'İletişime Geçildi', badge: 'bg-amber-100 text-amber-800 border-amber-200' },
  in_review: { label: 'Değerlendirmede', badge: 'bg-purple-100 text-purple-800 border-purple-200' },
  approved: { label: 'Onaylandı', badge: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  rejected: { label: 'Reddedildi', badge: 'bg-red-100 text-red-800 border-red-200' },
};

async function getAdminHeaders(): Promise<HeadersInit> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function formatWaPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length >= 12) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `9${digits}`;
  if (digits.length === 10) return `90${digits}`;
  return digits;
}

export default function AdminFranchiseTab() {
  const [items, setItems] = useState<FranchiseApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FranchiseStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const fetchItems = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setLoading(true);
      setError('');
    }
    try {
      const headers = await getAdminHeaders();
      const res = await fetch('/api/franchise/admin', { headers });
      const json = (await res.json()) as { ok?: boolean; items?: FranchiseApplication[]; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Franchise başvuruları yüklenemedi.');
        return;
      }
      const list = json.items ?? [];
      setItems(list);
      setNoteDrafts(
        Object.fromEntries(list.map((it) => [it.id, it.admin_notes ?? ''])),
      );
    } catch {
      setError('Sunucu bağlantısı kurulamadı.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers = await getAdminHeaders();
        const res = await fetch('/api/franchise/admin', { headers });
        const json = (await res.json()) as { ok?: boolean; items?: FranchiseApplication[]; error?: string };
        if (!active) return;
        if (!res.ok || !json.ok) {
          setError(json.error || 'Franchise başvuruları yüklenemedi.');
          return;
        }
        const list = json.items ?? [];
        setItems(list);
        setNoteDrafts(
          Object.fromEntries(list.map((it) => [it.id, it.admin_notes ?? ''])),
        );
      } catch {
        if (active) setError('Sunucu bağlantısı kurulamadı.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleUpdate(id: string, patch: { status?: FranchiseStatus; admin_notes?: string }) {
    setSavingId(id);
    try {
      const headers = await getAdminHeaders();
      const res = await fetch('/api/franchise/admin', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id, ...patch }),
      });
      const json = (await res.json()) as { ok?: boolean; item?: FranchiseApplication; error?: string };
      if (!res.ok || !json.ok || !json.item) {
        showToast(json.error || 'Güncelleme başarısız.');
        return;
      }
      const updated = json.item;
      setItems((prev) => prev.map((it) => (it.id === id ? updated : it)));
      showToast('Başvuru güncellendi.');
    } catch {
      showToast('Bağlantı hatası.');
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Bu franchise başvurusunu silmek istediğinize emin misiniz?')) return;
    setSavingId(id);
    try {
      const headers = await getAdminHeaders();
      const res = await fetch(`/api/franchise/admin?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers,
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast(json.error || 'Silme işlemi başarısız.');
        return;
      }
      setItems((prev) => prev.filter((it) => it.id !== id));
      showToast('Başvuru silindi.');
    } catch {
      showToast('Bağlantı hatası.');
    } finally {
      setSavingId(null);
    }
  }

  const stats = useMemo(() => {
    return {
      total: items.length,
      newCount: items.filter((i) => i.status === 'new').length,
      activeCount: items.filter((i) => i.status === 'contacted' || i.status === 'in_review').length,
      approvedCount: items.filter((i) => i.status === 'approved').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (statusFilter !== 'all' && it.status !== statusFilter) return false;
      if (!q) return true;
      const hay = `${it.first_name} ${it.last_name} ${it.phone} ${it.email ?? ''} ${it.city} ${it.district}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, statusFilter]);

  return (
    <div className="space-y-5">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 bg-taam-charcoal text-white px-4 py-2.5 rounded-xl shadow-lg font-accent text-xs">
          {toast}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-taam-gray">Toplam Başvuru</div>
          <div className="font-display text-3xl text-taam-charcoal mt-1">{stats.total}</div>
        </div>
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-blue-700">Yeni Başvurular</div>
          <div className="font-display text-3xl text-blue-700 mt-1">{stats.newCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-amber-700">Görüşme / İnceleme</div>
          <div className="font-display text-3xl text-amber-700 mt-1">{stats.activeCount}</div>
        </div>
        <div className="bg-white rounded-2xl border border-taam-tile p-4">
          <div className="font-accent text-xs text-emerald-700">Onaylanan</div>
          <div className="font-display text-3xl text-emerald-700 mt-1">{stats.approvedCount}</div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-taam-tile p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-taam-gray" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ad, telefon, şehir veya ilçe ara..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-taam-tile text-sm font-accent focus:outline-none focus:border-taam-blue"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'new', 'contacted', 'in_review', 'approved', 'rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-accent font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-taam-blue text-white'
                  : 'bg-taam-off-white text-taam-gray hover:text-taam-charcoal'
              }`}
            >
              {st === 'all' ? 'Tümü' : STATUS_META[st].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void fetchItems()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-taam-off-white hover:bg-taam-tile/60 text-taam-charcoal text-xs font-accent font-semibold transition-colors"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Yenile
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm font-accent text-red-700">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-taam-tile p-8 text-center font-accent text-sm text-taam-gray">
          Franchise başvuruları yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-taam-tile p-10 text-center space-y-2">
          <Building2 size={32} className="text-taam-gray/40 mx-auto" />
          <div className="font-display text-xl text-taam-charcoal">Henüz başvuru yok</div>
          <p className="font-accent text-xs text-taam-gray">
            `/franchise` sayfasından gelen tüm başvurular burada ve `info@taamclub.com` e-postanızda görünür.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const meta = STATUS_META[item.status] ?? STATUS_META.new;
            const waPhone = formatWaPhone(item.phone);
            const noteVal = noteDrafts[item.id] ?? '';
            const noteDirty = noteVal !== (item.admin_notes ?? '');
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-taam-tile p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl text-taam-charcoal leading-none">
                        {item.first_name} {item.last_name}
                      </h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-accent font-semibold border ${meta.badge}`}>
                        {meta.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-accent text-taam-gray pt-1">
                      <span className="inline-flex items-center gap-1 font-semibold text-taam-charcoal">
                        <MapPin size={13} className="text-taam-red" />
                        {item.city} / {item.district}
                      </span>
                      <span>
                        {new Date(item.created_at).toLocaleString('tr-TR', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Quick contact actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${item.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-taam-blue text-white text-xs font-accent font-semibold hover:opacity-90"
                    >
                      <Phone size={13} /> {item.phone}
                    </a>
                    <a
                      href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Merhaba ${item.first_name} Bey/Hanım, TAAM Club franchise başvurunuz (${item.city} / ${item.district}) ile ilgili ulaşıyoruz.`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-accent font-semibold hover:bg-emerald-700"
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </a>
                    {item.email && (
                      <a
                        href={`mailto:${item.email}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-taam-off-white border border-taam-tile text-taam-charcoal text-xs font-accent hover:bg-taam-tile/40"
                      >
                        <Mail size={13} /> {item.email}
                      </a>
                    )}
                  </div>
                </div>

                {/* Status & Admin Notes */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-taam-tile/60 items-center">
                  <div className="md:col-span-3">
                    <label className="block font-accent text-[11px] text-taam-gray mb-1">Durum</label>
                    <select
                      value={item.status}
                      disabled={savingId === item.id}
                      onChange={(e) =>
                        void handleUpdate(item.id, { status: e.target.value as FranchiseStatus })
                      }
                      className="w-full rounded-xl border border-taam-tile bg-taam-off-white/50 px-3 py-2 text-xs font-accent font-semibold text-taam-charcoal focus:outline-none focus:border-taam-blue"
                    >
                      {(Object.keys(STATUS_META) as FranchiseStatus[]).map((st) => (
                        <option key={st} value={st}>
                          {STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-7">
                    <label className="block font-accent text-[11px] text-taam-gray mb-1">Yönetici Notu</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={noteVal}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        placeholder="Görüşme notu, lokasyon detayı vb."
                        className="flex-1 rounded-xl border border-taam-tile px-3 py-2 text-xs font-accent text-taam-charcoal focus:outline-none focus:border-taam-blue"
                      />
                      {noteDirty && (
                        <button
                          type="button"
                          disabled={savingId === item.id}
                          onClick={() => void handleUpdate(item.id, { admin_notes: noteVal })}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-taam-blue text-white text-xs font-accent font-semibold hover:opacity-90"
                        >
                          <Save size={13} /> Kaydet
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 flex md:justify-end pt-4 md:pt-4">
                    <button
                      type="button"
                      disabled={savingId === item.id}
                      onClick={() => void handleDelete(item.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 text-xs font-accent font-semibold transition-colors"
                    >
                      <Trash2 size={13} /> Sil
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

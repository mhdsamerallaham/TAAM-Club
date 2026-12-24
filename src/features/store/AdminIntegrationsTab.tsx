import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Plug,
  RefreshCw,
  ShieldCheck,
  Store,
  Truck,
  Zap,
} from 'lucide-react';
import {
  adminLoadStoreOverview,
  adminSaveIntegration,
  adminSyncMarketplace,
  adminTestIntegration,
  DEFAULT_INTEGRATIONS,
  type StoreIntegrationConfig,
} from './storeClient';

const ENV_HINTS: Record<StoreIntegrationConfig['providerKey'], string[]> = {
  pawapay: ['PAWAPAY_ENV=sandbox|production', 'PAWAPAY_API_TOKEN=...', 'PAWAPAY_WEBHOOK_SECRET=...'],
  yurtici_kargo: ['YURTICI_ENV=sandbox|production', 'YURTICI_USERNAME=...', 'YURTICI_PASSWORD=...', 'YURTICI_CUSTOMER_CODE=...'],
  trendyol_market: ['TRENDYOL_ENV=sandbox|production', 'TRENDYOL_SELLER_ID=...', 'TRENDYOL_API_KEY=...', 'TRENDYOL_API_SECRET=...'],
  yemeksepeti_market: ['YEMEKSEPETI_ENV=sandbox|production', 'YEMEKSEPETI_VENDOR_ID=...', 'YEMEKSEPETI_API_KEY=...'],
};

const CATEGORY_META: Record<StoreIntegrationConfig['category'], { label: string; icon: React.ReactNode }> = {
  payment: { label: 'Ödeme Altyapısı', icon: <CreditCard size={18} className="text-taam-red" /> },
  cargo: { label: 'Kargo Entegrasyonu', icon: <Truck size={18} className="text-taam-blue" /> },
  marketplace: { label: 'Pazaryeri Entegrasyonu', icon: <Store size={18} className="text-emerald-700" /> },
};

export default function AdminIntegrationsTab() {
  const [integrations, setIntegrations] = useState<StoreIntegrationConfig[]>(DEFAULT_INTEGRATIONS);
  const [productCount, setProductCount] = useState(67);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    let active = true;
    (async () => {
      const data = await adminLoadStoreOverview();
      if (!active) return;
      setIntegrations(data.integrations);
      setProductCount(data.products.length);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleToggle(item: StoreIntegrationConfig) {
    const updated = { ...item, enabled: !item.enabled };
    const next = await adminSaveIntegration(updated);
    setIntegrations(next);
    notify(`${item.displayName} ${updated.enabled ? 'etkinleştirildi' : 'pasife alındı'}.`);
  }

  async function handleModeChange(item: StoreIntegrationConfig, mode: StoreIntegrationConfig['mode']) {
    const updated = { ...item, mode };
    const next = await adminSaveIntegration(updated);
    setIntegrations(next);
    notify(`${item.displayName} modu "${mode}" olarak kaydedildi.`);
  }

  async function handleTest(providerKey: StoreIntegrationConfig['providerKey']) {
    setBusyKey(providerKey);
    const res = await adminTestIntegration(providerKey);
    setIntegrations(res.integrations);
    setBusyKey(null);
    notify(res.message);
  }

  async function handleSync(providerKey: 'trendyol_market' | 'yemeksepeti_market') {
    setBusyKey(`sync:${providerKey}`);
    const res = await adminSyncMarketplace(providerKey, productCount);
    setIntegrations(res.integrations);
    setBusyKey(null);
    notify(res.message);
  }

  function copyWebhookUrl() {
    const url = `${window.location.origin}/api/store?action=pawapay-webhook`;
    navigator.clipboard?.writeText(url).catch(() => null);
    notify('PawaPay Webhook URL panoya kopyalandı.');
  }

  if (loading) {
    return <div className="p-8 text-sm text-taam-gray font-accent">Entegrasyonlar yükleniyor...</div>;
  }

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 px-4 py-3 rounded-xl bg-taam-blue text-white text-xs font-bold shadow-xl flex items-center gap-2 max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Security Banner */}
      <div className="bg-white rounded-2xl border border-taam-tile p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-11 h-11 rounded-xl bg-taam-blue/10 text-taam-blue flex items-center justify-center shrink-0">
          <ShieldCheck size={22} />
        </div>
        <div className="text-xs space-y-1">
          <p className="font-bold text-sm text-taam-charcoal">Entegrasyon Merkezi (Kargo • Ödeme • Pazaryerleri)</p>
          <p className="text-taam-gray leading-relaxed">
            Tüm 4 entegrasyonun adaptör altyapısı hazırdır. Gizli API anahtarları güvenlik gereği tarayıcıda değil yalnızca sunucu
            ortam değişkenlerinde (<code className="font-mono text-taam-blue">.env.local</code> / Vercel Env) saklanır. Anahtar
            girilene kadar tüm servisler güvenli <strong>Test/Mock</strong> modunda çalışır.
          </p>
        </div>
      </div>

      {/* 4 Integration Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {integrations.map((item) => {
          const cat = CATEGORY_META[item.category];
          const isMarketplace = item.providerKey === 'trendyol_market' || item.providerKey === 'yemeksepeti_market';

          return (
            <div key={item.providerKey} className="bg-white rounded-2xl border border-taam-tile p-5 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-taam-off-white border border-taam-tile flex items-center justify-center">
                      {cat.icon}
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-taam-gray">{cat.label}</span>
                      <h3 className="font-bold text-base text-taam-charcoal">{item.displayName}</h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      item.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {item.enabled ? 'Aktif' : 'Pasif'}
                  </button>
                </div>

                {/* Mode selector */}
                <div className="flex items-center justify-between gap-2 text-xs bg-taam-off-white p-3 rounded-xl">
                  <span className="font-semibold text-taam-charcoal flex items-center gap-1.5">
                    <Plug size={13} /> Çalışma Modu:
                  </span>
                  <div className="inline-flex rounded-lg bg-white border border-taam-tile p-0.5">
                    {(['mock', 'sandbox', 'live'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleModeChange(item, m)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                          item.mode === m ? 'bg-taam-blue text-white' : 'text-taam-gray hover:text-taam-charcoal'
                        }`}
                      >
                        {m === 'mock' ? 'Test/Mock' : m === 'sandbox' ? 'Sandbox' : 'Canlı'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Webhook helper for PawaPay */}
                {item.providerKey === 'pawapay' && (
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-xs flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="font-bold text-taam-blue block">Webhook Endpoint:</span>
                      <code className="font-mono text-[11px] text-taam-charcoal">/api/store?action=pawapay-webhook</code>
                    </div>
                    <button
                      type="button"
                      onClick={copyWebhookUrl}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-taam-blue font-bold shrink-0"
                    >
                      <Copy size={12} /> Kopyala
                    </button>
                  </div>
                )}

                {/* Env variables needed */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-taam-gray uppercase tracking-wider">
                    Gerekli Sunucu Env Değişkenleri
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ENV_HINTS[item.providerKey].map((envVar) => (
                      <code
                        key={envVar}
                        className="px-2 py-0.5 rounded-md bg-taam-off-white border border-taam-tile font-mono text-[11px] text-taam-charcoal"
                      >
                        {envVar.split('=')[0]}
                      </code>
                    ))}
                  </div>
                </div>

                {/* Last Status */}
                <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 text-xs text-taam-charcoal">
                  <span className="font-bold">Durum: </span>
                  <span>{item.lastStatus}</span>
                  {item.lastSyncAt && (
                    <p className="text-[11px] text-taam-gray mt-1">
                      Son senkronizasyon: {new Date(item.lastSyncAt).toLocaleString('tr-TR')}
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-3 border-t border-taam-tile">
                <button
                  type="button"
                  disabled={busyKey === item.providerKey}
                  onClick={() => handleTest(item.providerKey)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-taam-blue text-white text-xs font-bold hover:bg-taam-red transition-colors disabled:opacity-60"
                >
                  <Zap size={13} />
                  {busyKey === item.providerKey ? 'Test Ediliyor...' : 'Bağlantıyı Test Et'}
                </button>

                {isMarketplace && (
                  <button
                    type="button"
                    disabled={busyKey === `sync:${item.providerKey}`}
                    onClick={() => handleSync(item.providerKey as 'trendyol_market' | 'yemeksepeti_market')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-taam-blue text-taam-blue text-xs font-bold hover:bg-taam-blue/5 transition-colors disabled:opacity-60"
                  >
                    <RefreshCw size={13} />
                    {busyKey === `sync:${item.providerKey}`
                      ? 'Eşleniyor...'
                      : `Kataloğu Senkronize Et (${productCount})`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

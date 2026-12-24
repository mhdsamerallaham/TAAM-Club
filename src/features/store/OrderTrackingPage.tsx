import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Search, Truck } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { trackStoreOrder, type StoreOrder } from './storeClient';
import StoreLegalFooter from './StoreLegalFooter';

const STATUS_LABELS: Record<StoreOrder['orderStatus'], { tr: string; en: string; color: string }> = {
  new: { tr: 'Sipariş Alındı', en: 'Order Received', color: 'bg-blue-100 text-blue-800' },
  preparing: { tr: 'Hazırlanıyor', en: 'Preparing', color: 'bg-amber-100 text-amber-800' },
  shipped: { tr: 'Yurtiçi Kargoya Verildi', en: 'Shipped via Yurtiçi Kargo', color: 'bg-indigo-100 text-indigo-800' },
  delivered: { tr: 'Teslim Edildi', en: 'Delivered', color: 'bg-emerald-100 text-emerald-800' },
  cancelled: { tr: 'İptal Edildi', en: 'Cancelled', color: 'bg-red-100 text-red-800' },
};

export default function OrderTrackingPage() {
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const [orderNo, setOrderNo] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<
    (StoreOrder & { trackingInfo?: { statusText: string; updatedAt: string } | null }) | null
  >(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);
    const res = await trackStoreOrder(orderNo, phone);
    setLoading(false);
    if (!res.ok || !res.order) {
      setError(res.error || (isEn ? 'Order not found.' : 'Sipariş bulunamadı.'));
      return;
    }
    setResult(res.order);
  }

  return (
    <div className="min-h-screen bg-taam-off-white pt-28 md:pt-36 pb-20">
      <SEOHead
        title={isEn ? 'Order & Cargo Tracking | TAAM Club' : 'Sipariş & Yurtiçi Kargo Takibi | TAAM Club'}
        description={
          isEn
            ? 'Track your TAAM Gastro-Market order and Yurtiçi Kargo shipment status.'
            : 'TAAM Gastro-Market sipariş durumunuzu ve Yurtiçi Kargo takip numaranızı sorgulayın.'
        }
        canonicalPath="/siparis-takip"
      />

      <div className="container-taam max-w-2xl">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-taam-blue text-white flex items-center justify-center mx-auto mb-4">
            <Package className="w-7 h-7" />
          </div>
          <h1 className="font-display font-800 text-3xl sm:text-4xl text-taam-blue">
            {isEn ? 'Order & Cargo Tracking' : 'Sipariş & Kargo Takibi'}
          </h1>
          <p className="mt-2 text-sm text-taam-blue/70">
            {isEn
              ? 'Enter your order number and phone number to check Yurtiçi Kargo status.'
              : 'Sipariş numaranızı ve telefon numaranızı girerek Yurtiçi Kargo durumunu sorgulayın.'}
          </p>
        </div>

        <form onSubmit={handleSearch} className="bg-white rounded-3xl border border-taam-blue/10 p-6 md:p-8 space-y-4 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-taam-blue mb-1.5">
                {isEn ? 'Order Number *' : 'Sipariş Numarası *'}
              </label>
              <input
                type="text"
                required
                value={orderNo}
                onChange={(e) => setOrderNo(e.target.value)}
                placeholder="TAAM-261215-XXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm font-mono uppercase focus:outline-none focus:border-taam-blue"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-taam-blue mb-1.5">
                {isEn ? 'Phone Number *' : 'Telefon Numarası *'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="05XX XXX XX XX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-taam btn-taam-blue w-full py-3 text-sm font-bold flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            <span>{loading ? (isEn ? 'Searching...' : 'Sorgulanıyor...') : isEn ? 'Track Order' : 'Siparişi Sorgula'}</span>
          </button>
        </form>

        {result && (
          <div className="mt-6 bg-white rounded-3xl border border-taam-blue/10 p-6 md:p-8 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-taam-blue/10">
              <div>
                <p className="text-xs text-taam-blue/60">{isEn ? 'Order No' : 'Sipariş No'}</p>
                <p className="font-mono font-bold text-lg text-taam-blue">{result.orderNo}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${STATUS_LABELS[result.orderStatus].color}`}>
                {isEn ? STATUS_LABELS[result.orderStatus].en : STATUS_LABELS[result.orderStatus].tr}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-xs text-taam-blue/60">{isEn ? 'Recipient' : 'Alıcı'}</p>
                <p className="font-semibold text-taam-blue">{result.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-taam-blue/60">{isEn ? 'Destination' : 'Teslimat'}</p>
                <p className="font-semibold text-taam-blue">
                  {result.district} / {result.city}
                </p>
              </div>
              <div>
                <p className="text-xs text-taam-blue/60">{isEn ? 'Total' : 'Toplam Tutar'}</p>
                <p className="font-bold text-taam-red">{result.total.toLocaleString('tr-TR')} TL</p>
              </div>
              <div>
                <p className="text-xs text-taam-blue/60">{isEn ? 'Cargo Tracking No' : 'Yurtiçi Kargo Takip No'}</p>
                <p className="font-mono font-bold text-taam-blue">
                  {result.cargoTrackingNo || (isEn ? 'Pending dispatch' : 'Kargo barkodu bekleniyor')}
                </p>
              </div>
            </div>

            {result.trackingInfo && (
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-start gap-3 text-xs text-indigo-900">
                <Truck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">{result.trackingInfo.statusText}</p>
                  <p className="text-indigo-700/80 mt-0.5">
                    {new Date(result.trackingInfo.updatedAt).toLocaleString('tr-TR')}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-8 text-center">
          <Link to={toLocalizedPath('/magaza', lang)} className="text-sm font-semibold text-taam-blue hover:text-taam-red">
            ← {isEn ? 'Return to TAAM Gastro-Market' : 'TAAM Gastro-Market’e Dön'}
          </Link>
        </div>
      </div>

      <StoreLegalFooter />
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, Lock, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { submitStoreOrder, type StoreOrder } from './storeClient';
import { calculateCartTotals, useCartStore } from './useCartStore';
import StoreLegalFooter, { PaymentCardBadges } from './StoreLegalFooter';

export default function CheckoutPage() {
  const { items, shippingConfig, updateQty, removeItem, clearCart } = useCartStore();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const totals = calculateCartTotals(items, shippingConfig);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [acceptedPreInfo, setAcceptedPreInfo] = useState(false);
  const [acceptedDistanceSales, setAcceptedDistanceSales] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<StoreOrder | null>(null);

  const formatTL = (n: number) =>
    `${n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} TL`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (items.length === 0) return;
    if (!acceptedPreInfo || !acceptedDistanceSales) {
      setError(
        isEn
          ? 'Please confirm the Pre-Information Form and Distance Sales Agreement to proceed.'
          : 'Devam etmek için Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi onaylarını işaretleyiniz.',
      );
      return;
    }
    setSubmitting(true);

    const res = await submitStoreOrder({
      customerName,
      customerPhone,
      customerEmail: customerEmail || undefined,
      city,
      district,
      addressLine,
      orderNote: orderNote || undefined,
      items: items.map((i) => ({
        productId: i.productId,
        name: isEn ? i.nameEn : i.nameTr,
        sku: i.sku,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        imageUrl: i.imageUrl,
      })),
      shippingConfig,
    });

    setSubmitting(false);
    if (!res.ok || !res.order) {
      setError(res.error || (isEn ? 'Order could not be placed.' : 'Sipariş oluşturulamadı.'));
      return;
    }

    setCompletedOrder(res.order);
    clearCart();
  }

  return (
    <div className="min-h-screen bg-taam-off-white pt-24 md:pt-32 pb-16">
      <SEOHead
        title={isEn ? 'Cart & Checkout | TAAM Club' : 'Sepet ve Ödeme | TAAM Club Gastro-Market'}
        description={
          isEn
            ? 'Complete your TAAM Gastro-Market order securely with 3D Secure card payment and Yurtiçi Kargo.'
            : 'TAAM Gastro-Market siparişinizi 3D Secure kredi/banka kartı ve Yurtiçi Kargo ile güvenle tamamlayın.'
        }
        canonicalPath="/sepet"
        noindex
      />

      <div className="container-taam max-w-6xl">
        <h1 className="font-display font-800 text-3xl sm:text-4xl text-taam-blue mb-8">
          {isEn ? 'Cart & Checkout' : 'Sepet & Sipariş Tamamlama'}
        </h1>

        {completedOrder ? (
          <div className="bg-white rounded-3xl border border-emerald-200 p-8 md:p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-5">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="font-display font-800 text-2xl sm:text-3xl text-taam-blue">
              {isEn ? 'Order Received!' : 'Siparişiniz Alındı!'}
            </h2>
            <p className="mt-2 text-taam-blue/70 text-sm sm:text-base">
              {isEn
                ? 'Thank you for shopping at TAAM Gastro-Market. Your order details are below.'
                : 'TAAM Gastro-Market alışverişiniz için teşekkür ederiz. Sipariş özetiniz aşağıdadır.'}
            </p>

            <div className="mt-6 p-5 rounded-2xl bg-taam-off-white text-left space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-taam-blue/70">{isEn ? 'Order No:' : 'Sipariş No:'}</span>
                <span className="font-mono font-bold text-taam-blue">{completedOrder.orderNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-taam-blue/70">{isEn ? 'Payment Reference:' : 'Ödeme Referansı:'}</span>
                <span className="font-semibold text-emerald-700">
                  {completedOrder.paymentRef}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-taam-blue/70">{isEn ? 'Carrier:' : 'Kargo:'}</span>
                <span className="font-semibold text-taam-blue">{shippingConfig.cargoCarrierName}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-taam-blue/10 font-bold text-taam-blue">
                <span>{isEn ? 'Total Paid:' : 'Toplam Tutar:'}</span>
                <span>{formatTL(completedOrder.total)}</span>
              </div>
            </div>

            {completedOrder.paymentMessage && (
              <p className="mt-4 text-xs text-taam-blue/60">{completedOrder.paymentMessage}</p>
            )}

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                to={toLocalizedPath('/siparis-takip', lang)}
                className="btn-taam btn-taam-blue px-6 py-3 text-sm"
              >
                {isEn ? 'Track Order' : 'Siparişimi Takip Et'}
              </Link>
              <Link
                to={toLocalizedPath('/magaza', lang)}
                className="btn-taam btn-taam-red px-6 py-3 text-sm"
              >
                {isEn ? 'Continue Shopping' : 'Alışverişe Devam Et'}
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-taam-blue/10 p-12 text-center max-w-xl mx-auto">
            <ShoppingBag className="w-12 h-12 text-taam-blue/30 mx-auto mb-4" />
            <h2 className="font-display font-700 text-xl text-taam-blue mb-2">
              {isEn ? 'Your cart is empty' : 'Sepetinizde ürün bulunmuyor'}
            </h2>
            <p className="text-sm text-taam-blue/60 mb-6">
              {isEn
                ? 'Add artisanal olive oils, mezes, jams, and spices from TAAM Gastro-Market.'
                : 'TAAM Gastro-Market doğal lezzetlerini sepetinize ekleyerek hemen sipariş verebilirsiniz.'}
            </p>
            <Link to={toLocalizedPath('/magaza', lang)} className="btn-taam btn-taam-red px-6 py-3 text-sm">
              {isEn ? 'Go to Store' : 'Mağazaya Git'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Delivery + PawaPay Form */}
            <form
              onSubmit={handleSubmit}
              autoComplete="on"
              method="post"
              className="lg:col-span-7 bg-white rounded-3xl border border-taam-blue/10 p-6 md:p-8 space-y-6"
            >
              <div>
                <h2 className="font-display font-700 text-xl text-taam-blue mb-1">
                  {isEn ? 'Delivery Information' : 'Teslimat Bilgileri'}
                </h2>
                <p className="text-xs text-taam-blue/60">
                  {isEn
                    ? `Dispatched via ${shippingConfig.cargoCarrierName} across Turkey.`
                    : `Siparişleriniz ${shippingConfig.cargoCarrierName} ile tüm Türkiye’ye gönderilir.`}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-bold text-taam-blue mb-1.5">
                    {isEn ? 'Full Name *' : 'Ad Soyad *'}
                  </label>
                  <input
                    id="checkout-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="shipping name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                    placeholder={isEn ? 'Jane Doe' : 'Adınız Soyadınız'}
                  />
                </div>
                <div>
                  <label htmlFor="checkout-tel" className="block text-xs font-bold text-taam-blue mb-1.5">
                    {isEn ? 'Phone Number *' : 'Telefon Numarası *'}
                  </label>
                  <input
                    id="checkout-tel"
                    name="tel"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="shipping tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                    placeholder="05XX XXX XX XX"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="checkout-email" className="block text-xs font-bold text-taam-blue mb-1.5">
                    {isEn ? 'Email (Optional)' : 'E-posta (Opsiyonel)'}
                  </label>
                  <input
                    id="checkout-email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="shipping email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                    placeholder="ornek@mail.com"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-city" className="block text-xs font-bold text-taam-blue mb-1.5">
                    {isEn ? 'City *' : 'İl *'}
                  </label>
                  <input
                    id="checkout-city"
                    name="address-level1"
                    type="text"
                    required
                    autoComplete="shipping address-level1"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                    placeholder="İstanbul"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-district" className="block text-xs font-bold text-taam-blue mb-1.5">
                    {isEn ? 'District *' : 'İlçe *'}
                  </label>
                  <input
                    id="checkout-district"
                    name="address-level2"
                    type="text"
                    required
                    autoComplete="shipping address-level2"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                    placeholder={isEn ? 'Gaziosmanpaşa' : 'İlçe'}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="checkout-street-address" className="block text-xs font-bold text-taam-blue mb-1.5">
                  {isEn ? 'Full Delivery Address *' : 'Açık Teslimat Adresi *'}
                </label>
                <textarea
                  id="checkout-street-address"
                  name="street-address"
                  required
                  rows={3}
                  autoComplete="shipping street-address"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                  placeholder={isEn ? 'Neighborhood, street, building & apartment no...' : 'Mahalle, sokak, bina ve daire numarası...'}
                />
              </div>

              <div>
                <label htmlFor="checkout-order-note" className="block text-xs font-bold text-taam-blue mb-1.5">
                  {isEn ? 'Order Note (Optional)' : 'Sipariş Notu (Opsiyonel)'}
                </label>
                <input
                  id="checkout-order-note"
                  name="order-note"
                  type="text"
                  autoComplete="off"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm focus:outline-none focus:border-taam-blue"
                  placeholder={isEn ? 'Delivery note...' : 'Kurye veya paketleme notunuz...'}
                />
              </div>

              {/* Secure Card / VakıfBank 3D Secure Virtual POS Section */}
              <div className="p-4 sm:p-5 rounded-2xl bg-taam-blue/5 border border-taam-blue/15 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-sm text-taam-blue">
                    <CreditCard className="w-4 h-4 text-taam-red" />
                    <span>{isEn ? 'Credit / Debit Card (3D Secure)' : 'Kredi / Banka Kartı ile Güvenli Ödeme (3D Secure)'}</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                    256-Bit SSL
                  </span>
                </div>
                <PaymentCardBadges compact />
                <p className="text-xs text-taam-blue/70 leading-relaxed">
                  {isEn
                    ? 'Your card details are never stored on our servers. All online card payments are processed via 256-bit SSL encryption and 3D Secure verification.'
                    : 'Kart bilgileriniz sunucularımızda saklanmaz. Tüm kart ödemeleri 256-Bit SSL şifreleme ve 3D Secure doğrulama protokolü ile banka Sanal POS altyapısı üzerinden güvenle işlenir.'}
                </p>
              </div>

              {/* Mandatory Turkish E-Commerce Legal Checkboxes */}
              <div className="space-y-2.5 pt-1">
                <label className="flex items-start gap-2.5 text-xs text-taam-blue/80 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedPreInfo}
                    onChange={(e) => setAcceptedPreInfo(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-taam-blue/30 text-taam-blue focus:ring-taam-blue shrink-0"
                  />
                  <span>
                    <Link
                      to={toLocalizedPath('/on-bilgilendirme-formu', lang)}
                      target="_blank"
                      className="font-bold text-taam-blue underline hover:text-taam-red"
                    >
                      {isEn ? 'Pre-Information Form' : 'Ön Bilgilendirme Formu'}
                    </Link>
                    {isEn ? ' has been read and approved.' : '’nu okudum ve onaylıyorum.'}
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs text-taam-blue/80 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedDistanceSales}
                    onChange={(e) => setAcceptedDistanceSales(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-taam-blue/30 text-taam-blue focus:ring-taam-blue shrink-0"
                  />
                  <span>
                    <Link
                      to={toLocalizedPath('/mesafeli-satis-sozlesmesi', lang)}
                      target="_blank"
                      className="font-bold text-taam-blue underline hover:text-taam-red"
                    >
                      {isEn ? 'Distance Sales Agreement' : 'Mesafeli Satış Sözleşmesi'}
                    </Link>
                    {' '}&amp;{' '}
                    <Link
                      to={toLocalizedPath('/iptal-ve-iade-kosullari', lang)}
                      target="_blank"
                      className="font-bold text-taam-blue underline hover:text-taam-red"
                    >
                      {isEn ? 'Cancellation & Return Policy' : 'İptal ve İade Koşulları'}
                    </Link>
                    {isEn ? ' have been read and accepted.' : '’nı okudum, kabul ediyorum.'}
                  </span>
                </label>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="btn-taam btn-taam-red w-full py-3.5 text-sm sm:text-base font-bold flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {submitting
                    ? isEn
                      ? 'Processing Order...'
                      : 'Sipariş İşleniyor...'
                    : isEn
                      ? `Proceed to Payment (${formatTL(totals.total)})`
                      : `Güvenli Ödemeye Geç (${formatTL(totals.total)})`}
                </span>
              </button>
            </form>

            {/* Right: Order Summary */}
            <aside className="lg:col-span-5 bg-white rounded-3xl border border-taam-blue/10 p-6 md:p-7 space-y-5">
              <h2 className="font-display font-700 text-xl text-taam-blue">
                {isEn ? 'Order Summary' : 'Sipariş Özeti'} ({totals.itemCount})
              </h2>

              <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.productId} className="flex gap-3 pb-3 border-b border-taam-blue/10 last:border-0">
                    <img
                      src={item.imageUrl}
                      alt={isEn ? item.nameEn : item.nameTr}
                      className="w-16 h-16 rounded-xl object-cover bg-taam-off-white shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-taam-blue line-clamp-2">
                        {isEn ? item.nameEn : item.nameTr}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-taam-blue/15 bg-taam-off-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.quantity - 1)}
                            className="p-1 text-taam-blue hover:text-taam-red"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold text-taam-blue">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.quantity + 1)}
                            className="p-1 text-taam-blue hover:text-taam-red"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-taam-blue">
                            {formatTL(item.unitPrice * item.quantity)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="text-taam-blue/40 hover:text-taam-red"
                            aria-label="Sil"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-3 border-t border-taam-blue/10 text-sm">
                <div className="flex justify-between text-taam-blue/70">
                  <span>{isEn ? 'Subtotal' : 'Ara Toplam'}</span>
                  <span className="font-semibold text-taam-blue">{formatTL(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-taam-blue/70">
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-taam-red" />
                    {shippingConfig.cargoCarrierName}
                  </span>
                  <span className={totals.isFreeShipping ? 'font-bold text-emerald-700' : 'font-semibold text-taam-blue'}>
                    {totals.isFreeShipping ? (isEn ? 'Free' : 'Ücretsiz') : formatTL(totals.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-taam-blue/10 text-lg font-extrabold text-taam-blue">
                  <span>{isEn ? 'Total' : 'Genel Toplam'}</span>
                  <span className="text-taam-red">{formatTL(totals.total)}</span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      <StoreLegalFooter />
    </div>
  );
}

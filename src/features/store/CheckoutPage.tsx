import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Info,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { calculateCartTotals, useCartStore } from './useCartStore';
import StoreLegalFooter, { PaymentCardBadges } from './StoreLegalFooter';

type CheckoutStep = 'delivery' | 'payment';

const CHECKOUT_DRAFT_KEY = 'taam-checkout-draft-v1';

interface CheckoutDraft {
  step: CheckoutStep;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  city: string;
  district: string;
  addressLine: string;
  orderNote: string;
  acceptedPreInfo: boolean;
  acceptedDistanceSales: boolean;
}

function loadCheckoutDraft(): Partial<CheckoutDraft> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<CheckoutDraft>) : {};
  } catch {
    return {};
  }
}

function detectCardBrand(digits: string): 'VISA' | 'Mastercard' | 'TROY' | null {
  if (!digits) return null;
  if (digits.startsWith('4')) return 'VISA';
  if (digits.startsWith('9792')) return 'TROY';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  return null;
}

function formatCardNumberInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function CheckoutPage() {
  const { items, shippingConfig, updateQty, removeItem } = useCartStore();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const totals = calculateCartTotals(items, shippingConfig);

  const initialDraft = loadCheckoutDraft();
  const [step, setStep] = useState<CheckoutStep>(initialDraft.step === 'payment' ? 'payment' : 'delivery');

  // Step 1: Delivery Info (non-sensitive draft persisted in sessionStorage across refresh)
  const [customerName, setCustomerName] = useState(initialDraft.customerName ?? '');
  const [customerPhone, setCustomerPhone] = useState(initialDraft.customerPhone ?? '');
  const [customerEmail, setCustomerEmail] = useState(initialDraft.customerEmail ?? '');
  const [city, setCity] = useState(initialDraft.city ?? '');
  const [district, setDistrict] = useState(initialDraft.district ?? '');
  const [addressLine, setAddressLine] = useState(initialDraft.addressLine ?? '');
  const [orderNote, setOrderNote] = useState(initialDraft.orderNote ?? '');
  const [acceptedPreInfo, setAcceptedPreInfo] = useState(Boolean(initialDraft.acceptedPreInfo));
  const [acceptedDistanceSales, setAcceptedDistanceSales] = useState(Boolean(initialDraft.acceptedDistanceSales));

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const draft: CheckoutDraft = {
        step,
        customerName,
        customerPhone,
        customerEmail,
        city,
        district,
        addressLine,
        orderNote,
        acceptedPreInfo,
        acceptedDistanceSales,
      };
      window.sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage errors
    }
  }, [
    step,
    customerName,
    customerPhone,
    customerEmail,
    city,
    district,
    addressLine,
    orderNote,
    acceptedPreInfo,
    acceptedDistanceSales,
  ]);

  // Step 2: Card Payment UI (strictly client-side state; never stored or sent to backend)
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [posPendingNotice, setPosPendingNotice] = useState(false);
  const [error, setError] = useState('');

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardBrand = detectCardBrand(cardDigits);

  const formatTL = (n: number) =>
    `${n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} TL`;

  function handleProceedToPayment(e: React.FormEvent) {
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

    if (!cardHolder && customerName) {
      setCardHolder(customerName.toUpperCase());
    }
    setPosPendingNotice(false);
    setStep('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setPosPendingNotice(false);

    if (cardHolder.trim().length < 3) {
      setError(isEn ? 'Please enter the cardholder name.' : 'Lütfen kart üzerindeki ad soyad bilgisini giriniz.');
      return;
    }
    if (cardDigits.length !== 16) {
      setError(isEn ? 'Please enter a valid 16-digit card number.' : 'Lütfen 16 haneli geçerli bir kart numarası giriniz.');
      return;
    }
    const expMatch = /^(\d{2})\/(\d{2})$/.exec(cardExpiry.trim());
    const expMonth = expMatch ? Number(expMatch[1]) : 0;
    if (!expMatch || expMonth < 1 || expMonth > 12) {
      setError(isEn ? 'Please enter a valid expiry date (MM/YY).' : 'Lütfen geçerli bir son kullanma tarihi (AA/YY) giriniz.');
      return;
    }
    if (cardCvv.replace(/\D/g, '').length < 3) {
      setError(isEn ? 'Please enter a valid 3-digit CVV code.' : 'Lütfen 3 haneli CVV güvenlik kodunu giriniz.');
      return;
    }

    // Banka Sanal POS canlı aktivasyonu tamamlanana kadar sipariş oluşturulmaz ve kart verisi iletilmez.
    setPosPendingNotice(true);
  }

  return (
    <div className="min-h-screen bg-taam-off-white pt-24 md:pt-32 pb-0">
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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <h1 className="font-display font-800 text-3xl sm:text-4xl text-taam-blue">
            {isEn ? 'Cart & Checkout' : 'Sepet & Güvenli Ödeme'}
          </h1>

          {items.length > 0 && (
            <ol className="flex items-center gap-2 text-xs sm:text-sm font-semibold" aria-label="Ödeme adımları">
              <li
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  step === 'delivery'
                    ? 'bg-taam-blue text-white border-taam-blue'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                {step === 'payment' ? <CheckCircle2 className="w-4 h-4" /> : <span>1.</span>}
                <span>{isEn ? 'Delivery Info' : 'Teslimat Bilgileri'}</span>
              </li>
              <span className="text-taam-blue/30">→</span>
              <li
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  step === 'payment'
                    ? 'bg-taam-blue text-white border-taam-blue'
                    : 'bg-white text-taam-blue/60 border-taam-blue/15'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{isEn ? '2. Card Payment (3D Secure)' : '2. Kart ile Ödeme (3D Secure)'}</span>
              </li>
            </ol>
          )}
        </div>

        {items.length === 0 ? (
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
            {/* Left Column: Step 1 (Delivery) OR Step 2 (3D Secure Card Payment) */}
            {step === 'delivery' ? (
              <form
                onSubmit={handleProceedToPayment}
                autoComplete="on"
                method="post"
                className="lg:col-span-7 bg-white rounded-3xl border border-taam-blue/10 p-6 md:p-8 space-y-6"
              >
                <div>
                  <h2 className="font-display font-700 text-xl text-taam-blue mb-1">
                    {isEn ? '1. Delivery & Billing Information' : '1. Teslimat ve Fatura Bilgileri'}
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
                      {isEn ? 'Email *' : 'E-posta *'}
                    </label>
                    <input
                      id="checkout-email"
                      name="email"
                      type="email"
                      inputMode="email"
                      required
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

                {/* Mandatory Turkish E-Commerce Legal Checkboxes */}
                <div className="p-4 rounded-2xl bg-taam-off-white border border-taam-blue/10 space-y-2.5">
                  <label className="flex items-start gap-2.5 text-xs text-taam-blue/85 cursor-pointer">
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

                  <label className="flex items-start gap-2.5 text-xs text-taam-blue/85 cursor-pointer">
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
                  className="btn-taam btn-taam-red w-full py-3.5 text-sm sm:text-base font-bold flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {isEn
                      ? `Continue to Payment (${formatTL(totals.total)})`
                      : `Ödeme Adımına Geç (${formatTL(totals.total)})`}
                  </span>
                </button>
              </form>
            ) : (
              <form
                onSubmit={handlePaymentSubmit}
                autoComplete="on"
                className="lg:col-span-7 bg-white rounded-3xl border border-taam-blue/10 p-6 md:p-8 space-y-6"
              >
                {/* Delivery Summary Pill + Edit Back */}
                <div className="p-4 rounded-2xl bg-taam-off-white border border-taam-blue/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="text-xs text-taam-blue/80 space-y-0.5">
                    <p className="font-bold text-taam-blue">
                      {customerName} • {customerPhone}
                    </p>
                    <p className="line-clamp-1">
                      {addressLine}, {district} / {city}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setPosPendingNotice(false);
                      setStep('delivery');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-taam-blue hover:text-taam-red shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {isEn ? 'Edit Delivery Info' : 'Teslimat Bilgilerini Düzenle'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display font-700 text-xl text-taam-blue">
                      {isEn ? '2. Secure Card Payment (3D Secure)' : '2. Kredi / Banka Kartı ile Ödeme'}
                    </h2>
                    <p className="text-xs text-taam-blue/60 mt-0.5">
                      {isEn
                        ? '256-Bit SSL encrypted 3D Secure Virtual POS screen.'
                        : '256-Bit SSL korumalı 3D Secure Sanal POS ödeme ekranı.'}
                    </p>
                  </div>
                  <PaymentCardBadges compact />
                </div>

                {/* Live Visual Card Preview */}
                <div className="rounded-2xl bg-gradient-to-br from-[#002664] via-[#003488] to-[#001A45] text-white p-5 sm:p-6 shadow-md space-y-5">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-7 rounded-md bg-amber-300/90 border border-amber-100/60" aria-hidden="true" />
                    <span className="text-xs font-extrabold tracking-widest uppercase text-white/90">
                      {cardBrand || 'VISA / MASTERCARD / TROY'}
                    </span>
                  </div>
                  <p className="font-mono text-lg sm:text-xl tracking-[0.18em] text-white/95">
                    {cardNumber || '•••• •••• •••• ••••'}
                  </p>
                  <div className="flex items-end justify-between text-xs">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-white/55">
                        {isEn ? 'Card Holder' : 'Kart Sahibi'}
                      </p>
                      <p className="font-semibold tracking-wide uppercase mt-0.5">
                        {cardHolder || (isEn ? 'FULL NAME' : 'AD SOYAD')}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-wider text-white/55">
                        {isEn ? 'Expires' : 'SKT'}
                      </p>
                      <p className="font-mono font-semibold mt-0.5">{cardExpiry || 'AA/YY'}</p>
                    </div>
                  </div>
                </div>

                {/* Card Inputs */}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="cc-name" className="block text-xs font-bold text-taam-blue mb-1.5">
                      {isEn ? 'Name on Card *' : 'Kart Üzerindeki Ad Soyad *'}
                    </label>
                    <input
                      id="cc-name"
                      name="cc-name"
                      type="text"
                      required
                      autoComplete="cc-name"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm uppercase focus:outline-none focus:border-taam-blue"
                      placeholder="AD SOYAD"
                    />
                  </div>

                  <div>
                    <label htmlFor="cc-number" className="block text-xs font-bold text-taam-blue mb-1.5">
                      {isEn ? 'Card Number *' : 'Kart Numarası *'}
                    </label>
                    <input
                      id="cc-number"
                      name="cc-number"
                      type="text"
                      inputMode="numeric"
                      required
                      autoComplete="cc-number"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm font-mono tracking-wider focus:outline-none focus:border-taam-blue"
                      placeholder="0000 0000 0000 0000"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="cc-exp" className="block text-xs font-bold text-taam-blue mb-1.5">
                        {isEn ? 'Expiry Date (MM/YY) *' : 'Son Kullanma Tarihi (AA/YY) *'}
                      </label>
                      <input
                        id="cc-exp"
                        name="cc-exp"
                        type="text"
                        inputMode="numeric"
                        required
                        autoComplete="cc-exp"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm font-mono focus:outline-none focus:border-taam-blue"
                        placeholder="AA/YY"
                      />
                    </div>
                    <div>
                      <label htmlFor="cc-csc" className="block text-xs font-bold text-taam-blue mb-1.5">
                        CVV / CVC *
                      </label>
                      <input
                        id="cc-csc"
                        name="cc-csc"
                        type="password"
                        inputMode="numeric"
                        required
                        autoComplete="cc-csc"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-taam-blue/20 text-sm font-mono focus:outline-none focus:border-taam-blue"
                        placeholder="•••"
                      />
                    </div>
                  </div>
                </div>

                {/* Installment Option (Single Payment) */}
                <div className="p-4 rounded-2xl bg-taam-off-white border border-taam-blue/10 space-y-2">
                  <p className="text-xs font-bold text-taam-blue">
                    {isEn ? 'Payment Option' : 'Ödeme Seçeneği'}
                  </p>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-white border-2 border-taam-blue text-xs sm:text-sm cursor-pointer">
                    <span className="inline-flex items-center gap-2 font-bold text-taam-blue">
                      <input type="radio" name="installment" defaultChecked className="text-taam-blue" />
                      {isEn ? 'Single Payment (Tek Çekim)' : 'Tek Çekim (Peşin)'}
                    </span>
                    <span className="font-extrabold text-taam-red">{formatTL(totals.total)}</span>
                  </label>
                </div>

                {/* 3D Secure Guarantee Notice */}
                <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {isEn
                      ? 'Your card information is protected by 256-Bit SSL and 3D Secure verification. Card numbers are never stored on TAAM Club servers.'
                      : 'Ödemeniz 256-Bit SSL şifreleme ve 3D Secure SMS/uygulama doğrulaması ile güvence altındadır. Kart bilgileriniz TAAM Club sunucularında kesinlikle kaydedilmez.'}
                  </p>
                </div>

                {error && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {error}
                  </div>
                )}

                {posPendingNotice && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs sm:text-sm text-amber-950 flex items-start gap-3">
                    <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">
                        {isEn
                          ? '3D Secure Virtual POS Activation Pending'
                          : 'VakıfBank 3D Secure Sanal POS Aktivasyonu Bekleniyor'}
                      </p>
                      <p className="leading-relaxed text-amber-900/90">
                        {isEn
                          ? 'Virtual POS integration is awaiting bank activation. No charge has been made to your card and no order has been created.'
                          : 'Banka Sanal POS onay ve canlı API aktivasyon süreci devam etmektedir. Kartınızdan herhangi bir tahsilat yapılmamıştır ve sipariş oluşturulmamıştır.'}
                      </p>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-taam btn-taam-red w-full py-3.5 text-sm sm:text-base font-bold flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {isEn
                      ? `Pay Securely with 3D Secure (${formatTL(totals.total)})`
                      : `3D Secure ile Ödemeyi Tamamla (${formatTL(totals.total)})`}
                  </span>
                </button>
              </form>
            )}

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
                  <span>
                    {isEn ? 'Total' : 'Genel Toplam'}{' '}
                    <span className="text-xs font-medium text-taam-blue/60">
                      ({isEn ? 'VAT Included' : 'KDV Dahil'})
                    </span>
                  </span>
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

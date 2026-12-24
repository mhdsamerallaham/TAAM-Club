import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, Truck, ArrowRight } from 'lucide-react';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import { calculateCartTotals, useCartStore } from './useCartStore';

export default function CartDrawer() {
  const { items, isOpen, shippingConfig, closeDrawer, updateQty, removeItem } = useCartStore();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const totals = calculateCartTotals(items, shippingConfig);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeDrawer]);

  const formatTL = (n: number) =>
    `${n.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} TL`;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed top-0 right-0 bottom-0 z-[80] w-full max-w-md bg-taam-off-white shadow-2xl flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? 'Shopping Cart' : 'Alışveriş Sepeti'}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 bg-taam-blue text-white">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-taam-red" />
                <h2 className="font-display font-700 text-lg tracking-tight">
                  {isEn ? 'Your Cart' : 'Sepetiniz'} ({totals.itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                aria-label={isEn ? 'Close cart' : 'Sepeti kapat'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Free Shipping Progress Bar */}
            <div className="px-5 py-3 bg-white border-b border-taam-blue/10">
              <div className="flex items-center gap-2 text-xs font-medium text-taam-blue">
                <Truck className="w-4 h-4 text-taam-red shrink-0" />
                {totals.subtotal === 0 ? (
                  <span>
                    {isEn
                      ? `Free ${shippingConfig.cargoCarrierName} shipping on orders over ${formatTL(shippingConfig.freeShippingThreshold)}`
                      : `${formatTL(shippingConfig.freeShippingThreshold)} üzeri ücretsiz ${shippingConfig.cargoCarrierName}`}
                  </span>
                ) : totals.isFreeShipping ? (
                  <span className="text-emerald-700 font-semibold">
                    {isEn
                      ? `Congrats! Free ${shippingConfig.cargoCarrierName} shipping unlocked.`
                      : `Tebrikler! Ücretsiz ${shippingConfig.cargoCarrierName} kazandınız.`}
                  </span>
                ) : (
                  <span>
                    {isEn
                      ? `Add ${formatTL(totals.remainingForFreeShipping)} more for free shipping`
                      : `Ücretsiz kargo için ${formatTL(totals.remainingForFreeShipping)} daha ekleyin`}
                  </span>
                )}
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-taam-blue/10 overflow-hidden">
                <div
                  className="h-full bg-taam-red transition-all duration-300"
                  style={{ width: `${totals.freeShippingProgressPct}%` }}
                />
              </div>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-2xl bg-taam-blue/5 flex items-center justify-center mb-4">
                    <ShoppingBag className="w-8 h-8 text-taam-blue/40" />
                  </div>
                  <p className="font-display font-700 text-taam-blue text-lg mb-1">
                    {isEn ? 'Your cart is empty' : 'Sepetiniz henüz boş'}
                  </p>
                  <p className="text-sm text-taam-blue/60 mb-6 max-w-xs">
                    {isEn
                      ? 'Explore TAAM Gastro-Market olive oils, artisanal mezes, jams, and spices.'
                      : 'TAAM Gastro-Market zeytinyağları, enginar mezeleri, reçeller ve doğal baharatları keşfedin.'}
                  </p>
                  <Link
                    to={toLocalizedPath('/magaza', lang)}
                    onClick={closeDrawer}
                    className="btn-taam btn-taam-blue text-sm px-6 py-2.5"
                  >
                    {isEn ? 'Explore Store' : 'Mağazayı Keşfet'}
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex gap-3 p-3 rounded-xl bg-white border border-taam-blue/10 shadow-xs"
                  >
                    <Link
                      to={toLocalizedPath(`/magaza/${item.slug}`, lang)}
                      onClick={closeDrawer}
                      className="w-20 h-20 rounded-lg overflow-hidden bg-taam-off-white shrink-0"
                    >
                      <img
                        src={item.imageUrl}
                        alt={isEn ? item.nameEn : item.nameTr}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          to={toLocalizedPath(`/magaza/${item.slug}`, lang)}
                          onClick={closeDrawer}
                          className="font-semibold text-sm text-taam-blue hover:text-taam-red transition-colors line-clamp-2"
                        >
                          {isEn ? item.nameEn : item.nameTr}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.productId)}
                          className="text-taam-blue/40 hover:text-taam-red p-1 transition-colors shrink-0"
                          aria-label={isEn ? 'Remove item' : 'Ürünü kaldır'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center rounded-lg border border-taam-blue/15 bg-taam-off-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.quantity - 1)}
                            className="p-1.5 text-taam-blue hover:text-taam-red transition-colors"
                            aria-label="Azalt"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-bold text-taam-blue">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, item.quantity + 1)}
                            className="p-1.5 text-taam-blue hover:text-taam-red transition-colors"
                            aria-label="Artır"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="font-bold text-sm text-taam-blue">
                          {formatTL(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout CTA */}
            {items.length > 0 && (
              <div className="p-5 bg-white border-t border-taam-blue/10 space-y-3">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-taam-blue/70">
                    <span>{isEn ? 'Subtotal' : 'Ara Toplam'}</span>
                    <span className="font-semibold text-taam-blue">{formatTL(totals.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-taam-blue/70">
                    <span>{shippingConfig.cargoCarrierName}</span>
                    <span className={totals.isFreeShipping ? 'font-semibold text-emerald-700' : 'font-semibold text-taam-blue'}>
                      {totals.isFreeShipping ? (isEn ? 'Free' : 'Ücretsiz') : formatTL(totals.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-taam-blue/10 text-base font-bold text-taam-blue">
                    <span>{isEn ? 'Total' : 'Toplam'}</span>
                    <span>{formatTL(totals.total)}</span>
                  </div>
                </div>

                <Link
                  to={toLocalizedPath('/sepet', lang)}
                  onClick={closeDrawer}
                  className="btn-taam btn-taam-red w-full py-3 text-sm font-bold flex items-center justify-center gap-2"
                >
                  <span>{isEn ? 'Proceed to Checkout' : 'Siparişi Tamamla'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

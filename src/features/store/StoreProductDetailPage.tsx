import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import type { StoreCategory, StoreProduct } from './catalog';
import { STORE_PUBLIC_ENABLED } from './config';
import StoreLegalFooter from './StoreLegalFooter';
import { fetchStoreCatalog, getLocalCatalogSnapshot } from './storeClient';
import { useCartStore } from './useCartStore';

export default function StoreProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const addItem = useCartStore((s) => s.addItem);

  const initial = useMemo(() => getLocalCatalogSnapshot(), []);
  const [categories, setCategories] = useState<StoreCategory[]>(initial.categories);
  const [products, setProducts] = useState<StoreProduct[]>(initial.products);
  const [shipping, setShipping] = useState(initial.shipping);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let active = true;
    (async () => {
      const data = await fetchStoreCatalog();
      if (!active) return;
      setCategories(data.categories);
      setProducts(data.products);
      setShipping(data.shipping);
    })();
    return () => {
      active = false;
    };
  }, []);

  const product = useMemo(() => products.find((p) => p.slug === slug), [products, slug]);
  const category = useMemo(
    () => (product ? categories.find((c) => c.id === product.category_id) : undefined),
    [categories, product],
  );
  const related = useMemo(
    () =>
      product
        ? products.filter((p) => p.is_active && p.category_id === product.category_id && p.id !== product.id).slice(0, 4)
        : [],
    [products, product],
  );

  const formatTL = (n: number) => `${n.toLocaleString('tr-TR')} TL`;

  if (!product) {
    return (
      <div className="min-h-screen bg-taam-off-white pt-32 pb-20">
        <div className="container-taam text-center max-w-lg">
          <h1 className="font-display font-800 text-3xl text-taam-blue mb-3">
            {isEn ? 'Product Not Found' : 'Ürün Bulunamadı'}
          </h1>
          <p className="text-taam-blue/70 mb-6">
            {isEn ? 'This item may have been removed or renamed.' : 'Aradığınız ürün mağazamızda bulunamadı.'}
          </p>
          <Link to={toLocalizedPath('/magaza', lang)} className="btn-taam btn-taam-blue px-6 py-3 text-sm">
            {isEn ? 'Back to Store' : 'Mağazaya Dön'}
          </Link>
        </div>
      </div>
    );
  }

  const title = isEn ? `${product.name_en} | TAAM Gastro-Market` : product.meta_title_tr;
  const description = isEn ? product.description_en : product.meta_desc_tr;
  const canonicalPath = `/magaza/${product.slug}`;

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: isEn ? product.name_en : product.name_tr,
    image: [`https://www.taamclub.com${product.image_url}`],
    description: isEn ? product.description_en : product.description_tr,
    sku: product.sku,
    brand: { '@type': 'Brand', name: 'TAAM Club' },
    offers: {
      '@type': 'Offer',
      url: `https://www.taamclub.com${toLocalizedPath(canonicalPath, lang)}`,
      priceCurrency: 'TRY',
      price: product.price,
      availability: product.stock_qty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: 'TAAM Club' },
    },
  };

  return (
    <div className="min-h-screen bg-taam-off-white pt-24 md:pt-32 pb-16">
      <SEOHead
        title={title}
        description={description}
        canonicalPath={canonicalPath}
        ogImage={product.image_url}
        noindex={!STORE_PUBLIC_ENABLED}
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: toLocalizedPath('/', lang) },
          { name: isEn ? 'Store' : 'Mağaza', item: toLocalizedPath('/magaza', lang) },
          ...(category
            ? [
                {
                  name: isEn ? category.name_en : category.name_tr,
                  item: toLocalizedPath(`/magaza/kategori/${category.slug}`, lang),
                },
              ]
            : []),
          { name: isEn ? product.name_en : product.name_tr, item: toLocalizedPath(canonicalPath, lang) },
        ]}
        schema={productSchema}
      />

      <div className="container-taam">
        {/* Breadcrumb / Back */}
        <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-taam-blue/70">
          <Link
            to={toLocalizedPath('/magaza', lang)}
            className="inline-flex items-center gap-1.5 hover:text-taam-red transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? 'All Products' : 'Tüm Ürünler'}
          </Link>
          {category && (
            <>
              <span>/</span>
              <Link
                to={toLocalizedPath(`/magaza/kategori/${category.slug}`, lang)}
                className="hover:text-taam-red transition-colors"
              >
                {isEn ? category.name_en : category.name_tr}
              </Link>
            </>
          )}
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl border border-taam-blue/10 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-2">
          {/* Product Image */}
          <div className="bg-taam-off-white aspect-square lg:aspect-auto flex items-center justify-center p-6 md:p-10">
            <img
              src={product.image_url}
              alt={isEn ? product.name_en : product.name_tr}
              className="w-full max-w-md aspect-square object-cover rounded-2xl shadow-md"
            />
          </div>

          {/* Product Details */}
          <div className="p-6 md:p-10 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {category && (
                  <span className="px-3 py-1 rounded-full bg-taam-blue/5 text-taam-blue text-xs font-bold">
                    {isEn ? category.name_en : category.name_tr}
                  </span>
                )}
                {product.weight_label && (
                  <span className="px-3 py-1 rounded-full bg-taam-off-white text-taam-blue/80 text-xs font-semibold border border-taam-blue/10">
                    {product.weight_label}
                  </span>
                )}
                <span className="text-xs text-taam-blue/50 font-mono">SKU: {product.sku}</span>
              </div>

              <h1 className="font-display font-800 text-2xl sm:text-4xl text-taam-blue tracking-tight leading-tight">
                {isEn ? product.name_en : product.name_tr}
              </h1>

              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <span className="font-display font-800 text-3xl text-taam-red">{formatTL(product.price)}</span>
                <span className="text-xs font-semibold text-taam-blue/60">
                  ({isEn ? 'VAT Included' : 'KDV Dahil'})
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  {product.stock_qty > 0
                    ? isEn
                      ? `In stock (${product.stock_qty})`
                      : `Stokta (${product.stock_qty} adet)`
                    : isEn
                      ? 'Out of stock'
                      : 'Tükendi'}
                </span>
              </div>

              <p className="mt-5 text-sm sm:text-base text-taam-blue/80 leading-relaxed">
                {isEn ? product.description_en : product.description_tr}
              </p>

              {/* Quantity & Add to Cart */}
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <div className="inline-flex items-center justify-between sm:justify-center rounded-xl border border-taam-blue/20 bg-taam-off-white px-2">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="p-3 text-taam-blue hover:text-taam-red"
                    aria-label="Azalt"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-4 font-bold text-base text-taam-blue">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(99, q + 1))}
                    className="p-3 text-taam-blue hover:text-taam-red"
                    aria-label="Artır"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={product.stock_qty <= 0}
                  onClick={() => addItem(product, qty)}
                  className="btn-taam btn-taam-red flex-1 py-3.5 text-sm sm:text-base font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <ShoppingBag className="w-5 h-5" />
                  <span>
                    {isEn
                      ? `Add to Cart — ${formatTL(product.price * qty)}`
                      : `Sepete Ekle — ${formatTL(product.price * qty)}`}
                  </span>
                </button>
              </div>
            </div>

            {/* Shipping & Trust */}
            <div className="mt-8 pt-6 border-t border-taam-blue/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-taam-off-white">
                <Truck className="w-4 h-4 text-taam-red shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-taam-blue">{shipping.cargoCarrierName}</p>
                  <p className="text-taam-blue/70">
                    {isEn
                      ? `Free over ${formatTL(shipping.freeShippingThreshold)}, otherwise ${formatTL(shipping.flatShippingFee)}`
                      : `${formatTL(shipping.freeShippingThreshold)} üzeri ücretsiz, altı ${formatTL(shipping.flatShippingFee)}`}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-taam-off-white">
                <ShieldCheck className="w-4 h-4 text-taam-red shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-taam-blue">{isEn ? 'PawaPay Secure Payment' : 'PawaPay Güvenli Ödeme'}</p>
                  <p className="text-taam-blue/70">
                    {isEn ? 'Carefully packed glass & artisanal jars' : 'Kırılmaya karşı korumalı özel ambalaj'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <div className="mt-14">
            <h2 className="font-display font-800 text-2xl text-taam-blue mb-6">
              {isEn ? 'Similar Products' : 'Benzer Ürünler'}
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
              {related.map((item) => (
                <Link
                  key={item.id}
                  to={toLocalizedPath(`/magaza/${item.slug}`, lang)}
                  className="bg-white rounded-2xl border border-taam-blue/10 overflow-hidden hover:shadow-md transition-all flex flex-col"
                >
                  <div className="aspect-square bg-taam-off-white overflow-hidden">
                    <img
                      src={item.image_url}
                      alt={isEn ? item.name_en : item.name_tr}
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3.5">
                    <h3 className="font-display font-700 text-sm text-taam-blue line-clamp-2">
                      {isEn ? item.name_en : item.name_tr}
                    </h3>
                    <p className="mt-2 font-bold text-taam-red text-sm">{formatTL(item.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <StoreLegalFooter />
    </div>
  );
}

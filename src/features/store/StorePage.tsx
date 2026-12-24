import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, ShoppingBag, Truck, ShieldCheck, Sparkles, Package, SlidersHorizontal } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';
import type { StoreCategory, StoreProduct } from './catalog';
import { STORE_PUBLIC_ENABLED } from './config';
import StoreLegalFooter from './StoreLegalFooter';
import { fetchStoreCatalog, getLocalCatalogSnapshot } from './storeClient';
import { useCartStore } from './useCartStore';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

export default function StorePage() {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const addItem = useCartStore((s) => s.addItem);
  const setShippingConfig = useCartStore((s) => s.setShippingConfig);

  const initial = useMemo(() => getLocalCatalogSnapshot(), []);
  const [categories, setCategories] = useState<StoreCategory[]>(initial.categories);
  const [products, setProducts] = useState<StoreProduct[]>(initial.products);
  const [shipping, setShipping] = useState(initial.shipping);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  useEffect(() => {
    let active = true;
    (async () => {
      const data = await fetchStoreCatalog();
      if (!active) return;
      setCategories(data.categories);
      setProducts(data.products);
      setShipping(data.shipping);
      setShippingConfig(data.shipping);
    })();
    return () => {
      active = false;
    };
  }, [setShippingConfig]);

  const activeCategory = useMemo(
    () => (categorySlug ? categories.find((c) => c.slug === categorySlug) : undefined),
    [categories, categorySlug],
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.is_active) return false;
      if (activeCategory && p.category_id !== activeCategory.id) return false;
      if (!q) return true;
      return (
        p.name_tr.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.short_desc_tr.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.price - b.price;
      if (sortBy === 'price-desc') return b.price - a.price;
      if (sortBy === 'name-asc') return (isEn ? a.name_en : a.name_tr).localeCompare(isEn ? b.name_en : b.name_tr, 'tr');
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
  }, [products, activeCategory, query, sortBy, isEn]);

  const pageTitle = activeCategory
    ? isEn
      ? `${activeCategory.name_en} | TAAM Gastro-Market`
      : `${activeCategory.name_tr} | TAAM Club Gastro-Market`
    : isEn
      ? 'TAAM Gastro-Market | Artisanal Olive Oils, Mezes, Jams & Spices'
      : 'TAAM Gastro-Market | Doğal Zeytinyağı, Enginar, Reçel ve Gurme Ürünler';

  const pageDesc = activeCategory
    ? isEn
      ? activeCategory.description_en
      : activeCategory.description_tr
    : isEn
      ? 'Shop TAAM Club artisanal gastro-market products: cold-pressed olive oils, Aegean artichoke mezes, homemade jams, spices, and natural soaps with fast Yurtiçi Kargo delivery.'
      : 'TAAM Club Gastro-Market doğal lezzetleri: soğuk sıkım zeytinyağı, Ege enginar mezeleri, ev yapımı reçeller, doğal baharatlar ve bitkisel sabunlar. 1.000 TL üzeri ücretsiz Yurtiçi Kargo.';

  const canonicalPath = activeCategory ? `/magaza/kategori/${activeCategory.slug}` : '/magaza';

  const schema = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: pageTitle,
      description: pageDesc,
      url: `https://www.taamclub.com${toLocalizedPath(canonicalPath, lang)}`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: filteredProducts.length,
        itemListElement: filteredProducts.slice(0, 24).map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          url: `https://www.taamclub.com${toLocalizedPath(`/magaza/${p.slug}`, lang)}`,
          name: isEn ? p.name_en : p.name_tr,
        })),
      },
    }),
    [pageTitle, pageDesc, canonicalPath, lang, filteredProducts, isEn],
  );

  const formatTL = (n: number) => `${n.toLocaleString('tr-TR')} TL`;

  return (
    <div className="bg-taam-off-white min-h-screen">
      <SEOHead
        title={pageTitle}
        description={pageDesc}
        canonicalPath={canonicalPath}
        ogImage="/images/store/gastro-market-hero.webp"
        noindex={!STORE_PUBLIC_ENABLED}
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: toLocalizedPath('/', lang) },
          { name: isEn ? 'Store' : 'Mağaza', item: toLocalizedPath('/magaza', lang) },
          ...(activeCategory
            ? [
                {
                  name: isEn ? activeCategory.name_en : activeCategory.name_tr,
                  item: toLocalizedPath(`/magaza/kategori/${activeCategory.slug}`, lang),
                },
              ]
            : []),
        ]}
        schema={schema}
      />

      {/* Hero */}
      <section className="bg-taam-blue text-white pt-24 pb-8 md:pt-36 md:pb-20 relative overflow-hidden">
        {/* Background Studio Image + Readability Overlay */}
        <img
          src="/images/store/gastro-market-hero.webp"
          alt="TAAM Club Gastro-Market"
          className="absolute inset-0 w-full h-full object-cover object-center"
          fetchPriority="high"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#002664]/90 via-[#002664]/72 to-[#002664]/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#002664]/70 via-transparent to-[#002664]/35"
          aria-hidden="true"
        />
        <div className="container-taam relative z-10">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-accent font-700 tracking-widest uppercase text-white/90 mb-4">
              <Sparkles className="w-3.5 h-3.5 text-taam-red" />
              TAAM Gastro-Market
            </span>
            <h1 className="font-display font-800 text-3xl sm:text-5xl tracking-tight leading-tight">
              {activeCategory
                ? isEn
                  ? activeCategory.name_en
                  : activeCategory.name_tr
                : isEn
                  ? 'Artisanal Pantry & Gourmet Market'
                  : 'TAAM Club Gastro-Market'}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl">
              {activeCategory
                ? isEn
                  ? activeCategory.description_en
                  : activeCategory.description_tr
                : isEn
                  ? 'Handpicked Aegean olive oils, ready-to-serve artichoke mezes, homemade jams, spices, and natural soaps from Güzide Mertcan’s kitchen to your table.'
                  : 'Güzide Mertcan seçkisiyle erken hasat zeytinyağları, Ege enginar mezeleri, ev yapımı reçeller, doğal baharatlar ve katkısız gurme ürünler.'}
            </p>
          </div>

          {/* Value Badges */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-3xl">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 border border-white/10">
              <Truck className="w-5 h-5 text-taam-red shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-white">
                  {isEn
                    ? `Free Shipping Over ${formatTL(shipping.freeShippingThreshold)}`
                    : `${formatTL(shipping.freeShippingThreshold)} Üzeri Ücretsiz Kargo`}
                </p>
                <p className="text-white/70">
                  {isEn
                    ? `${shipping.cargoCarrierName} (${formatTL(shipping.flatShippingFee)} flat rate)`
                    : `${shipping.cargoCarrierName} (${formatTL(shipping.flatShippingFee)} sabit ücret)`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 border border-white/10">
              <ShieldCheck className="w-5 h-5 text-taam-red shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-white">{isEn ? '3D Secure Payment' : 'Güvenli Ödeme (3D Secure)'}</p>
                <p className="text-white/70">{isEn ? '256-bit SSL encrypted checkout' : '256-bit SSL korumalı sipariş altyapısı'}</p>
              </div>
            </div>
            <Link
              to={toLocalizedPath('/siparis-takip', lang)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 border border-white/10 hover:bg-white/15 transition-colors"
            >
              <Package className="w-5 h-5 text-taam-red shrink-0" />
              <div className="text-xs">
                <p className="font-bold text-white">{isEn ? 'Track Your Order' : 'Sipariş & Kargo Takibi'}</p>
                <p className="text-white/70">{isEn ? 'Check Yurtiçi Kargo status →' : 'Yurtiçi Kargo durumunu sorgula →'}</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Compact Sticky Filters & Single-Row Horizontal Category Rail on Mobile */}
      <section className="sticky top-16 md:top-20 z-30 bg-white/95 backdrop-blur-md border-b border-taam-blue/10 shadow-xs">
        <div className="container-taam py-2.5 md:py-3.5 space-y-2 md:space-y-3">
          {/* Single-row swipeable categories on mobile, wrapped on desktop */}
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 overflow-x-auto sm:overflow-visible -mx-4 px-4 sm:mx-0 sm:px-0 pb-0.5 sm:pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            <Link
              to={toLocalizedPath('/magaza', lang)}
              className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                !activeCategory
                  ? 'bg-taam-blue text-white shadow-xs'
                  : 'bg-taam-off-white text-taam-blue hover:bg-taam-blue/10 border border-taam-blue/10'
              }`}
            >
              {isEn ? `All (${products.filter((p) => p.is_active).length})` : `Tümü (${products.filter((p) => p.is_active).length})`}
            </Link>
            {categories
              .filter((c) => c.is_active)
              .map((cat) => {
                const count = products.filter((p) => p.is_active && p.category_id === cat.id).length;
                const isSelected = activeCategory?.id === cat.id;
                return (
                  <Link
                    key={cat.id}
                    to={toLocalizedPath(`/magaza/kategori/${cat.slug}`, lang)}
                    className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      isSelected
                        ? 'bg-taam-red text-white shadow-xs'
                        : 'bg-taam-off-white text-taam-blue hover:bg-taam-blue/10 border border-taam-blue/10'
                    }`}
                  >
                    {isEn ? cat.name_en : cat.name_tr} ({count})
                  </Link>
                );
              })}
          </div>

          {/* Compact single-row Search + Sort on mobile & desktop */}
          <div className="flex items-center gap-2 sm:justify-between">
            <div className="relative flex-1 min-w-0 sm:max-w-md">
              <Search className="w-4 h-4 text-taam-blue/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isEn ? 'Search products...' : 'Ürün ara...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-taam-blue/15 bg-taam-off-white text-xs sm:text-sm text-taam-blue placeholder:text-taam-blue/45 focus:outline-none focus:border-taam-blue"
              />
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 text-xs text-taam-blue/70">
              <SlidersHorizontal className="w-4 h-4 hidden sm:block" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-2.5 sm:px-3 py-2 rounded-xl border border-taam-blue/15 bg-white text-xs font-semibold text-taam-blue focus:outline-none focus:border-taam-blue"
                aria-label={isEn ? 'Sort products' : 'Ürünleri sırala'}
              >
                <option value="featured">{isEn ? 'Featured' : 'Öne Çıkan'}</option>
                <option value="price-asc">{isEn ? 'Price: Low → High' : 'Fiyat: Artan'}</option>
                <option value="price-desc">{isEn ? 'Price: High → Low' : 'Fiyat: Azalan'}</option>
                <option value="name-asc">{isEn ? 'Name: A-Z' : 'İsim: A-Z'}</option>
              </select>
              <span className="hidden sm:inline font-semibold text-taam-blue whitespace-nowrap">
                {filteredProducts.length} {isEn ? 'products' : 'ürün'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section className="container-taam py-5 sm:py-10 md:py-14">
        <div className="flex items-center justify-between mb-3.5 sm:hidden text-xs text-taam-blue/70">
          <span className="font-bold text-taam-blue truncate">
            {activeCategory ? (isEn ? activeCategory.name_en : activeCategory.name_tr) : isEn ? 'All Products' : 'Tüm Ürünler'}
          </span>
          <span className="shrink-0 font-semibold">
            {filteredProducts.length} {isEn ? 'items' : 'ürün'}
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-taam-blue/10">
            <p className="font-display font-700 text-xl text-taam-blue mb-2">
              {isEn ? 'No products found' : 'Aramanıza uygun ürün bulunamadı'}
            </p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="btn-taam btn-taam-blue text-sm px-5 py-2 mt-2"
            >
              {isEn ? 'Clear search' : 'Aramayı Temizle'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6">
            {filteredProducts.map((product) => {
              const cat = categories.find((c) => c.id === product.category_id);
              const outOfStock = product.stock_qty <= 0;
              return (
                <article
                  key={product.id}
                  className="group bg-white rounded-2xl border border-taam-blue/10 overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col"
                >
                  <Link
                    to={toLocalizedPath(`/magaza/${product.slug}`, lang)}
                    className="relative aspect-square bg-taam-off-white overflow-hidden block"
                  >
                    <img
                      src={product.image_url}
                      alt={isEn ? product.name_en : product.name_tr}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    {product.is_featured && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-taam-red text-white text-[9px] sm:text-[10px] font-bold uppercase tracking-wider shadow-xs">
                        {isEn ? 'Featured' : 'Öne Çıkan'}
                      </span>
                    )}
                    {product.weight_label && (
                      <span className="absolute bottom-2 right-2 px-1.5 sm:px-2 py-0.5 rounded-md bg-taam-blue/85 text-white text-[10px] font-semibold">
                        {product.weight_label}
                      </span>
                    )}
                  </Link>

                  <div className="p-2.5 sm:p-4 flex-1 flex flex-col">
                    {cat && (
                      <span className="text-[10px] sm:text-[11px] font-semibold text-taam-red/90 mb-0.5 sm:mb-1 truncate">
                        {isEn ? cat.name_en : cat.name_tr}
                      </span>
                    )}
                    <Link
                      to={toLocalizedPath(`/magaza/${product.slug}`, lang)}
                      className="font-display font-700 text-[13px] sm:text-base text-taam-blue group-hover:text-taam-red transition-colors line-clamp-2 leading-snug min-h-[2.25rem] sm:min-h-[2.75rem]"
                    >
                      {isEn ? product.name_en : product.name_tr}
                    </Link>
                    <p className="hidden sm:line-clamp-2 mt-1.5 text-xs text-taam-blue/65 flex-1">
                      {isEn ? product.short_desc_en : product.short_desc_tr}
                    </p>

                    <div className="mt-auto pt-2.5 sm:pt-3.5 border-t border-taam-blue/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div className="flex items-baseline justify-between sm:block">
                        <span className="font-display font-800 text-[15px] sm:text-lg text-taam-blue whitespace-nowrap">
                          {formatTL(product.price)}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addItem(product, 1)}
                        className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                          outOfStock
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-taam-blue text-white hover:bg-taam-red active:scale-95'
                        }`}
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span>{outOfStock ? (isEn ? 'Sold Out' : 'Tükendi') : isEn ? 'Add to Cart' : 'Sepete Ekle'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <StoreLegalFooter />
    </div>
  );
}

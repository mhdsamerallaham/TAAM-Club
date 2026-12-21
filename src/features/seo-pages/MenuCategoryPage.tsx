import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Flame, Leaf, MapPin, Phone, Sparkles, Star } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import NotFoundPage from '@/pages/NotFoundPage';
import { demoCategories, demoProducts } from '@/data/demo';
import { getAllProducts, getCategories } from '@/lib/supabase/queries';
import type { Category, Product } from '@/types';
import { MENU_CATEGORY_SEO_BY_SLUG, MENU_CATEGORY_SEO_PAGES } from './menuCategoriesData';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';

export default function MenuCategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const config = categorySlug ? MENU_CATEGORY_SEO_BY_SLUG.get(categorySlug) : undefined;
  const [remoteProducts, setRemoteProducts] = useState<Product[] | null>(null);
  const [remoteCategories, setRemoteCategories] = useState<Category[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getAllProducts(), getCategories()])
      .then(([all, cats]) => {
        if (cancelled) return;
        setRemoteProducts(all);
        setRemoteCategories(cats);
      })
      .catch(() => {
        // Keep demoProducts fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const products = (() => {
    if (!config) return [];
    const fallbackItems = demoProducts.filter(
      (p) => p.category_id === config.categoryId && p.is_active,
    );
    if (!remoteProducts) return fallbackItems;

    const demoCat = demoCategories.find((c) => c.id === config.categoryId);
    const norm = (s: string | undefined | null) =>
      (s || '')
        .toLowerCase()
        .replace(/ı/g, 'i')
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c')
        .trim();

    const targetSlugs = new Set(
      [config.slug, demoCat?.slug].filter(Boolean).map((s) => norm(s)),
    );
    const targetNames = new Set(
      [demoCat?.name_tr, demoCat?.name_en, config.shortLabel, config.shortLabelEn]
        .filter(Boolean)
        .map((s) => norm(s)),
    );

    const shortTr = norm(config.shortLabel);
    const shortEn = norm(config.shortLabelEn);
    const matchedIds = new Set<string>([config.categoryId]);
    for (const c of remoteCategories ?? []) {
      if (
        c.id === config.categoryId ||
        targetSlugs.has(norm(c.slug)) ||
        targetNames.has(norm(c.name_tr)) ||
        targetNames.has(norm(c.name_en)) ||
        (shortTr.length >= 3 && norm(c.name_tr).includes(shortTr)) ||
        (shortEn.length >= 3 && norm(c.name_en).includes(shortEn))
      ) {
        matchedIds.add(c.id);
      }
    }

    const remoteMatched = remoteProducts.filter((p) => {
      if (!p.is_active) return false;
      if (p.category_id && matchedIds.has(p.category_id)) return true;
      if (p.category) {
        if (targetSlugs.has(norm(p.category.slug))) return true;
        if (targetNames.has(norm(p.category.name_tr)) || targetNames.has(norm(p.category.name_en))) {
          return true;
        }
      }
      return false;
    });

    return remoteMatched.length > 0 ? remoteMatched : fallbackItems;
  })();

  if (!config) {
    return <NotFoundPage />;
  }

  const pageTitle = isEn && config.titleEn ? config.titleEn : config.title;
  const pageDesc = isEn && config.descriptionEn ? config.descriptionEn : config.description;
  const pageH1 = isEn && config.h1En ? config.h1En : config.h1;
  const pageSubtitle = isEn && config.subtitleEn ? config.subtitleEn : config.subtitle;
  const pageIntro = isEn && config.introEn ? config.introEn : config.intro;
  const pageShortLabel = isEn && config.shortLabelEn ? config.shortLabelEn : config.shortLabel;

  const menuSectionSchema = {
    '@type': 'MenuSection',
    '@id': `https://www.taamclub.com/menu/${config.slug}#section`,
    name: pageH1,
    description: pageDesc,
    hasMenuItem: products.map((p) => ({
      '@type': 'MenuItem',
      name: isEn && p.name_en ? p.name_en : p.name_tr,
      description: (isEn && p.description_en ? p.description_en : p.description_tr) ?? '',
      offers: {
        '@type': 'Offer',
        price: p.price,
        priceCurrency: 'TRY',
        availability: 'https://schema.org/InStock',
      },
    })),
  };

  return (
    <>
      <SEOHead
        title={pageTitle}
        description={pageDesc}
        canonicalPath={`/menu/${config.slug}`}
        ogType="restaurant.menu"
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          { name: isEn ? 'Menu' : 'Menü', item: isEn ? '/menu/en' : '/menu' },
          { name: pageShortLabel, item: toLocalizedPath(`/menu/${config.slug}`, lang) },
        ]}
        schema={menuSectionSchema}
      />

      {/* Hero */}
      <div className="bg-taam-blue pt-20 pb-12 md:pt-28 md:pb-16">
        <div className="container-taam">
          <Link
            to={toLocalizedPath('/menu', lang)}
            className="inline-flex items-center gap-2 text-white/70 hover:text-white font-accent text-xs uppercase tracking-widest mb-5 transition-colors"
          >
            <ArrowLeft size={14} /> {isEn ? 'Full TAAM Club Menu' : 'Tüm TAAM Club Menüsü'}
          </Link>
          <h1 className="text-display-md text-white leading-tight max-w-3xl">{pageH1}</h1>
          <p className="font-accent text-white/75 text-base md:text-lg mt-4 max-w-2xl leading-relaxed">
            {pageSubtitle}
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <a
              href="tel:+905393891537"
              className="btn-taam btn-taam-red text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <Phone size={14} /> 0539 389 15 37
            </a>
            <Link
              to={toLocalizedPath('/iletisim-ulasim', lang)}
              className="btn-taam btn-taam-outline-white text-xs px-5 py-2.5 inline-flex items-center gap-2"
            >
              <MapPin size={14} /> {isEn ? 'Address & Directions' : 'Adres & Yol Tarifi'}
            </Link>
          </div>
        </div>
      </div>

      {/* Category Intro & Products */}
      <div className="bg-white section-padding">
        <div className="container-taam max-w-4xl">
          <div className="mb-10 bg-taam-off-white border border-taam-tile rounded-2xl p-6 space-y-4">
            <p className="font-accent text-taam-gray text-base leading-relaxed">{pageIntro}</p>
            {config.relatedBlogSlugs && config.relatedBlogSlugs.length > 0 && (
              <div className="pt-3 border-t border-taam-tile flex flex-wrap items-center gap-3 text-xs font-accent">
                <span className="font-bold text-taam-charcoal uppercase tracking-wider">
                  {isEn ? 'Related Articles:' : 'İlgili Rehberler:'}
                </span>
                {config.relatedBlogSlugs.map((bSlug) => (
                  <Link
                    key={bSlug}
                    to={toLocalizedPath(`/blog/${bSlug}`, lang)}
                    className="text-taam-blue font-semibold underline underline-offset-4 hover:text-taam-red"
                  >
                    {bSlug.replace(/-/g, ' ')}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <h2 className="font-display text-taam-charcoal text-2xl md:text-3xl mb-6">
            {isEn
              ? `${pageShortLabel} Menu & Prices (${products.length} Items)`
              : `Güncel ${pageShortLabel} Menüsü ve Fiyat Listesi (${products.length} Ürün)`}
          </h2>

          <div className="divide-y divide-taam-tile border border-taam-tile rounded-2xl overflow-hidden bg-white">
            {products.map((product) => (
              <article key={product.id} className="flex gap-4 p-4 sm:p-5 hover:bg-taam-off-white/60 transition-colors">
                {product.image_url && (
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden flex-shrink-0 bg-taam-off-white">
                    <img
                      src={product.image_url}
                      alt={product.name_tr}
                      loading="lazy"
                      width={112}
                      height={112}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="flex-1">
                      <div className="flex flex-wrap gap-1.5 mb-1">
                        {product.is_new && (
                          <span className="inline-flex items-center gap-1 bg-taam-red text-white text-[11px] font-accent px-1.5 py-0.5 rounded">
                            <Sparkles size={10} /> Yeni
                          </span>
                        )}
                        {product.is_signature && (
                          <span className="inline-flex items-center gap-1 bg-taam-blue text-white text-[11px] font-accent px-1.5 py-0.5 rounded">
                            <Star size={10} /> İmza
                          </span>
                        )}
                        {product.is_spicy && (
                          <span className="inline-flex items-center gap-1 text-orange-600 bg-orange-50 text-[11px] font-accent px-1.5 py-0.5 rounded">
                            <Flame size={10} /> Acılı
                          </span>
                        )}
                        {product.is_vegetarian && (
                          <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 text-[11px] font-accent px-1.5 py-0.5 rounded">
                            <Leaf size={10} /> Vejetaryen
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-taam-charcoal text-lg md:text-xl leading-snug">
                        {isEn ? product.name_en : product.name_tr}
                      </h3>
                      {(isEn ? product.description_en : product.description_tr) && (
                        <p className="font-accent text-taam-gray text-sm leading-relaxed mt-1">
                          {isEn ? product.description_en : product.description_tr}
                        </p>
                      )}
                      {product.variants && product.variants.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {product.variants.map((v, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 bg-taam-off-white text-taam-charcoal text-xs font-accent px-2 py-0.5 rounded border border-taam-tile"
                            >
                              <span className="text-taam-gray">{isEn ? v.label_en : v.label_tr}:</span>
                              <span className="text-taam-blue font-bold">₺{v.price}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex-shrink-0 sm:text-right">
                      {product.variants && product.variants.length > 0 ? (
                        <span className="font-display text-taam-blue text-lg md:text-xl">
                          ₺{product.variants[0].price} – ₺{product.variants[product.variants.length - 1].price}
                        </span>
                      ) : (
                        <span className="font-display text-taam-blue text-xl md:text-2xl">
                          ₺{product.price.toFixed(0)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* FAQ */}
          {config.faqs.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display text-taam-charcoal text-2xl mb-5">
                {config.shortLabel} Hakkında Sıkça Sorulan Sorular
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {config.faqs.map((faq, idx) => (
                  <div key={idx} className="bg-taam-off-white rounded-2xl border border-taam-tile p-5">
                    <h3 className="font-display text-taam-charcoal text-lg mb-2">{faq.q}</h3>
                    <p className="font-accent text-taam-gray text-sm leading-relaxed">{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Other Menu Categories */}
          <section className="mt-12 pt-8 border-t border-taam-tile">
            <h2 className="font-display text-taam-charcoal text-xl mb-4">
              {isEn ? 'Other Menu Categories' : 'Diğer Menü Kategorilerimiz'}
            </h2>
            <div className="flex flex-wrap gap-2">
              {MENU_CATEGORY_SEO_PAGES.filter((c) => c.slug !== config.slug).map((cat) => (
                <Link
                  key={cat.slug}
                  to={toLocalizedPath(`/menu/${cat.slug}`, lang)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-taam-off-white hover:bg-taam-blue hover:text-white text-taam-charcoal font-accent text-xs transition-colors border border-taam-tile"
                >
                  {cat.shortLabel}
                  <ArrowRight size={12} />
                </Link>
              ))}
              <Link
                to={toLocalizedPath('/menu', lang)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-taam-blue text-white hover:bg-taam-blue-dark font-accent text-xs transition-colors"
              >
                {isEn ? 'Full Menu & Price List' : 'Tüm Menü & Fiyat Listesi'}
                <ArrowRight size={12} />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

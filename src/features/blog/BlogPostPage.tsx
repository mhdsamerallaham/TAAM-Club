import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import NotFoundPage from '@/pages/NotFoundPage';
import { SITE_CANONICAL_ORIGIN } from './posts';
import { getLocalizedBlogPostBySlug, getLocalizedBlogPosts } from './postsEn';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';

const INLINE_ROUTE_LABELS: Record<string, { tr: string; en: string }> = {
  '/menu': { tr: 'Menü', en: 'Menu' },
  '/menu/smash-burger': { tr: 'Smash Burger Menüsü', en: 'Smash Burger Menu' },
  '/menu/tavuk-burger': { tr: 'Tavuk Burger Menüsü', en: 'Chicken Burger Menu' },
  '/menu/citir-tavuk': { tr: 'Çıtır Tavuk Menüsü', en: 'Crispy Chicken Menu' },
  '/menu/cevirme-tavuk': { tr: 'Çevirme Tavuk Menüsü', en: 'Rotisserie Chicken Menu' },
  '/menu/pizza': { tr: 'Pizza Menüsü', en: 'Pizza Menu' },
  '/menu/panuozzo': { tr: 'Panuozzo Menüsü', en: 'Panuozzo Menu' },
  '/menu/kahvalti': { tr: 'Kahvaltı Menüsü', en: 'Breakfast Menu' },
  '/menu/salata-bar': { tr: 'Salata Bar', en: 'Salad Bar' },
  '/menu/cocuk-menusu': { tr: 'Çocuk Menüsü', en: 'Kids Menu' },
  '/iletisim-ulasim': { tr: 'Adres & Yol Tarifi', en: 'Address & Directions' },
  '/contact': { tr: 'İletişim', en: 'Contact' },
  '/rezervasyon': { tr: 'Online Rezervasyon', en: 'Online Reservation' },
  '/online-siparis': { tr: 'Online Sipariş', en: 'Online Order' },
  '/yemek-kartlari': { tr: 'Geçerli Yemek Kartları', en: 'Accepted Meal Cards' },
  '/guzide-mertcan-kimdir': { tr: 'Güzide Mertcan Kimdir?', en: 'Who Is Güzide Mertcan?' },
  '/kurucu-hakkinda': { tr: 'Kurucu Hikâyesi', en: 'Founder Story' },
  '/masterchef-guzide-restorani-nerede': { tr: 'Restoran Nerede?', en: 'Restaurant Location' },
  '/taam-club-nedir': { tr: 'TAAM Ne Demek?', en: 'What Does TAAM Mean?' },
  '/about': { tr: 'Hakkımızda', en: 'About' },
  '/franchise': { tr: 'Franchise', en: 'Franchise' },
  '/blog': { tr: 'Blog', en: 'Blog' },
};

function getInlineRouteLabel(rawPath: string, lang: 'tr' | 'en'): string {
  const clean = rawPath.replace(/\/en$/, '') || '/';
  const mapped = INLINE_ROUTE_LABELS[clean];
  if (mapped) return mapped[lang];
  if (clean.startsWith('/blog/')) {
    return lang === 'en' ? 'Read Guide' : 'İlgili Yazı';
  }
  return clean.replace(/^\//, '').replace(/-/g, ' ');
}

function renderTextWithInternalLinks(text: string, lang: 'tr' | 'en'): ReactNode[] {
  const groupRegex = /\((\/[a-z0-9-]+(?:\/[a-z0-9-]+)*(?:,\s*\/[a-z0-9-]+(?:\/[a-z0-9-]+)*)*)\)/g;
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = groupRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const routes = match[1].split(',').map((s) => s.trim());
    parts.push('(');
    routes.forEach((route, idx) => {
      if (idx > 0) parts.push(', ');
      const target = toLocalizedPath(route.replace(/\/en$/, '') || '/', lang);
      parts.push(
        <Link
          key={`${match!.index}-${route}`}
          to={target}
          className="text-taam-blue font-semibold underline underline-offset-4 hover:text-taam-red transition-colors"
        >
          {getInlineRouteLabel(route, lang)}
        </Link>,
      );
    });
    parts.push(')');
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const post = slug ? getLocalizedBlogPostBySlug(slug, lang) : undefined;

  if (!post || post.status !== 'published') {
    return <NotFoundPage />;
  }

  const allPosts = getLocalizedBlogPosts(lang);
  const related = allPosts.filter((p) => post.relatedSlugs.includes(p.slug)).slice(0, 3);
  const postCanonicalPath = toLocalizedPath(`/blog/${post.slug}`, lang);

  const schemas: Record<string, unknown>[] = [
    {
      '@type': 'Article',
      '@id': `${SITE_CANONICAL_ORIGIN}${postCanonicalPath}#article`,
      headline: post.title,
      description: post.metaDescription,
      image: post.image.startsWith('http') ? post.image : `${SITE_CANONICAL_ORIGIN}${post.image}`,
      datePublished: post.publishedAt.includes('T') ? post.publishedAt : `${post.publishedAt}T09:00:00+03:00`,
      dateModified: post.updatedAt.includes('T') ? post.updatedAt : `${post.updatedAt}T12:00:00+03:00`,
      inLanguage: isEn ? 'en-US' : 'tr-TR',
      author: {
        '@type': 'Organization',
        name: post.author,
        url: SITE_CANONICAL_ORIGIN,
      },
      publisher: {
        '@id': `${SITE_CANONICAL_ORIGIN}/#organization`,
      },
      mainEntityOfPage: `${SITE_CANONICAL_ORIGIN}${postCanonicalPath}`,
    },
  ];

  if (post.faq && post.faq.length > 0) {
    schemas.push({
      '@type': 'FAQPage',
      mainEntity: post.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a,
        },
      })),
    });
  }

  return (
    <>
      <SEOHead
        title={post.metaTitle}
        description={post.metaDescription}
        canonicalPath={`/blog/${post.slug}`}
        ogImage={post.image}
        ogType="article"
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          { name: 'Blog', item: isEn ? '/blog/en' : '/blog' },
          { name: post.title, item: postCanonicalPath },
        ]}
        schema={schemas}
      />

      <div className="bg-taam-blue pt-24 pb-12 md:pt-32 md:pb-16 text-white">
        <div className="container-taam max-w-3xl">
          <Link
            to={toLocalizedPath('/blog', lang)}
            className="inline-flex items-center gap-1.5 font-accent text-xs text-white/70 hover:text-white mb-5"
          >
            <ArrowLeft size={14} /> {isEn ? 'All Blog Posts' : 'Tüm Blog Yazıları'}
          </Link>
          <div className="flex flex-wrap items-center gap-3 text-xs font-accent text-white/70 mb-3">
            <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-white font-semibold">
              {post.category}
            </span>
            <span className="inline-flex items-center gap-1">
              <User size={12} /> {post.author}
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={12} /> {isEn ? 'Published:' : 'Yayın:'} {post.publishedAt} ({isEn ? 'Updated:' : 'Güncelleme:'} {post.updatedAt})
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock size={12} /> {post.readTimeMinutes} {isEn ? 'min read' : 'dk okuma'}
            </span>
          </div>
          <h1 className="text-display-sm text-white leading-tight">{post.title}</h1>
        </div>
      </div>

      <article className="bg-taam-off-white section-padding">
        <div className="container-taam max-w-3xl">
          <div className="rounded-2xl overflow-hidden border border-taam-tile mb-8 bg-white">
            <img
              src={post.image}
              alt={post.imageAlt}
              width={900}
              height={500}
              className="w-full h-64 sm:h-80 object-cover"
            />
          </div>

          {/* Cevap-Önce (GEO / AI Snippet) Özeti */}
          <div className="bg-white rounded-2xl border-l-4 border-taam-blue p-6 mb-8 shadow-xs space-y-4">
            <div>
              <div className="font-accent text-xs font-bold uppercase tracking-widest text-taam-blue mb-1.5">
                {isEn ? 'Quick Summary' : 'Kısa Özet'}
              </div>
              <p className="font-accent text-sm sm:text-base text-taam-charcoal leading-relaxed">
                {renderTextWithInternalLinks(post.directAnswer, lang)}
              </p>
            </div>
            {post.quickFacts && post.quickFacts.length > 0 && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-taam-tile">
                {post.quickFacts.map((fact) => (
                  <div key={fact.label} className="rounded-xl bg-taam-off-white px-4 py-3">
                    <dt className="font-accent text-[11px] font-bold uppercase tracking-wider text-taam-blue/80">
                      {fact.label}
                    </dt>
                    <dd className="font-accent text-sm font-semibold text-taam-charcoal mt-0.5">
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {/* Makale Bölümleri */}
          <div className="bg-white rounded-2xl border border-taam-tile p-6 sm:p-8 space-y-8">
            {post.sections.map((sec) => (
              <section key={sec.heading} className="space-y-3">
                <h2 className="font-display text-2xl sm:text-3xl text-taam-charcoal leading-tight">
                  {sec.heading}
                </h2>
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx} className="font-accent text-sm sm:text-base text-taam-gray leading-relaxed">
                    {renderTextWithInternalLinks(p, lang)}
                  </p>
                ))}
                {sec.bullets && sec.bullets.length > 0 && (
                  <ul className="list-disc pl-5 space-y-2 font-accent text-sm text-taam-charcoal">
                    {sec.bullets.map((b) => (
                      <li key={b}>{renderTextWithInternalLinks(b, lang)}</li>
                    ))}
                  </ul>
                )}
                {sec.table && sec.table.headers.length > 0 && (
                  <div className="overflow-x-auto pt-2">
                    <table className="w-full text-left font-accent text-xs sm:text-sm border border-taam-tile rounded-xl overflow-hidden">
                      <thead className="bg-taam-off-white text-taam-charcoal">
                        <tr>
                          {sec.table.headers.map((h) => (
                            <th key={h} className="px-3.5 py-2.5 font-bold border-b border-taam-tile">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-taam-tile text-taam-gray">
                        {sec.table.rows.map((row, rIdx) => (
                          <tr key={rIdx} className="bg-white">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-3.5 py-2.5 ${cIdx === 0 ? 'font-semibold text-taam-charcoal' : ''}`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}

            {/* Etkinlik Fotoğraf Galerisi */}
            {post.gallery && post.gallery.length > 0 && (
              <section className="pt-6 border-t border-taam-tile space-y-4">
                <h2 className="font-display text-2xl text-taam-charcoal">
                  {isEn ? 'Event Photo Gallery' : 'Etkinlikten Kareler'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {post.gallery.map((item) => (
                    <figure
                      key={item.src}
                      className="rounded-xl overflow-hidden border border-taam-tile bg-taam-off-white"
                    >
                      <img
                        src={item.src}
                        alt={item.alt}
                        loading="lazy"
                        className="w-full h-56 object-cover"
                      />
                      {item.caption && (
                        <figcaption className="px-3.5 py-2.5 font-accent text-xs text-taam-gray">
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* SSS */}
            {post.faq && post.faq.length > 0 && (
              <section className="pt-6 border-t border-taam-tile space-y-4">
                <h2 className="font-display text-2xl text-taam-charcoal">
                  {isEn ? 'Frequently Asked Questions' : 'Sık Sorulan Sorular'}
                </h2>
                {post.faq.map((f) => (
                  <div key={f.q}>
                    <h3 className="font-accent font-bold text-sm text-taam-blue mb-1">{f.q}</h3>
                    <p className="font-accent text-sm text-taam-gray">{renderTextWithInternalLinks(f.a, lang)}</p>
                  </div>
                ))}
              </section>
            )}

            {/* Panuozzo EN: Visiting Istanbul? Box */}
            {isEn && post.slug === 'panuozzo-nedir-italyan-ekmegi-taam-yorumu' && (
              <section className="p-5 rounded-2xl bg-taam-blue/5 border border-taam-blue/15 space-y-2">
                <h2 className="font-display text-xl text-taam-blue">Visiting Istanbul?</h2>
                <p className="font-accent text-sm text-taam-charcoal leading-relaxed">
                  Try fresh panuozzo and gourmet pizza at TAAM Club (Taam by Güzide Mertcan) in Gaziosmanpaşa, Istanbul:
                  Mevlana Mahallesi, 881. Sokak, No: 13 (TEM Cadde AVM). Open daily 08:00 – 22:00.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <a
                    href="https://maps.app.goo.gl/NT6mi5H2JUG4ynMF8"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-taam-blue underline underline-offset-4 hover:text-taam-red"
                  >
                    Open in Google Maps →
                  </a>
                  <Link
                    to={toLocalizedPath('/menu/pizza', lang)}
                    className="text-xs font-bold text-taam-blue underline underline-offset-4 hover:text-taam-red"
                  >
                    Explore Pizza Menu →
                  </Link>
                  <Link
                    to={toLocalizedPath('/menu/panuozzo', lang)}
                    className="text-xs font-bold text-taam-blue underline underline-offset-4 hover:text-taam-red"
                  >
                    Explore Panuozzo Menu →
                  </Link>
                </div>
              </section>
            )}

            {/* İç Link CTA */}
            <div className="pt-6 border-t border-taam-tile flex flex-wrap gap-3">
              <Link to={toLocalizedPath('/menu', lang)} className="btn-taam btn-taam-red text-sm px-6 py-3">
                {isEn ? 'View TAAM Club Menu' : 'TAAM Club Menüsünü Gör'}
              </Link>
              {post.slug === 'panuozzo-nedir-italyan-ekmegi-taam-yorumu' && (
                <>
                  <Link to={toLocalizedPath('/menu/panuozzo', lang)} className="btn-taam btn-taam-outline text-sm px-6 py-3">
                    {isEn ? 'Panuozzo Menu' : 'Panuozzo Menüsü'}
                  </Link>
                  <Link to={toLocalizedPath('/menu/pizza', lang)} className="btn-taam btn-taam-outline text-sm px-6 py-3">
                    {isEn ? 'Pizza Menu' : 'Pizza Menüsü'}
                  </Link>
                </>
              )}
              <Link to={toLocalizedPath('/iletisim-ulasim', lang)} className="btn-taam btn-taam-outline text-sm px-6 py-3">
                {isEn ? 'Address & Directions' : 'Adres & Yol Tarifi'}
              </Link>
              <Link to={toLocalizedPath('/online-siparis', lang)} className="btn-taam btn-taam-outline text-sm px-6 py-3">
                {isEn ? 'Online Order' : 'Online Sipariş'}
              </Link>
            </div>
          </div>

          {/* İlgili Yazılar */}
          {related.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl text-taam-charcoal mb-4">
                {isEn ? 'Related Articles' : 'İlgili Yazılar'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    to={toLocalizedPath(`/blog/${r.slug}`, lang)}
                    className="bg-white rounded-2xl border border-taam-tile p-5 hover:border-taam-blue transition-colors"
                  >
                    <div className="font-accent text-[11px] font-bold text-taam-blue mb-1">
                      {r.category}
                    </div>
                    <div className="font-display text-xl text-taam-charcoal leading-tight">
                      {r.title}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>
    </>
  );
}

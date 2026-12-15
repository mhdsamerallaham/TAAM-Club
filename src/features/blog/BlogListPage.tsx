import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { getLocalizedBlogPosts } from './postsEn';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';

const PAGE_SIZE = 6;

export default function BlogListPage() {
  const { lang } = useLangStore();
  const isEn = lang === 'en';
  const posts = useMemo(() => getLocalizedBlogPosts(lang), [lang]);
  const allLabel = isEn ? 'All' : 'Tümü';
  const categories = useMemo(
    () => [allLabel, ...Array.from(new Set(posts.map((p) => p.category)))],
    [posts, allLabel]
  );

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const activeCategory = selectedCategory ?? allLabel;

  const filtered = useMemo(
    () =>
      activeCategory === allLabel
        ? posts
        : posts.filter((p) => p.category === activeCategory),
    [posts, activeCategory, allLabel]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <SEOHead
        title={isEn ? 'TAAM Club Blog | Gourmet Burgers, Menu & Istanbul Guides' : 'TAAM Club Blog | Gurme Burger, Menü ve Gaziosmanpaşa Rehberleri'}
        description={isEn ? 'TAAM Club blog: Gourmet smash burgers, 24-hour marinated crispy chicken, panuozzo, and culinary stories from Istanbul.' : 'TAAM Club blog: Gaziosmanpaşa yeme-içme rehberi, gurme smash burger, 24 saat marinasyonlu çıtır tavuk, panuozzo ve ev yapımı sos hikâyeleri.'}
        canonicalPath="/blog"
        breadcrumbs={[
          { name: isEn ? 'Home' : 'Ana Sayfa', item: isEn ? '/en' : '/' },
          { name: 'Blog', item: isEn ? '/blog/en' : '/blog' },
        ]}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            {isEn ? '— TAAM Club Journal & Guides' : '— TAAM Club Dergi & Rehber'}
          </span>
          <h1 className="text-display-lg text-white leading-none">Blog</h1>
          <p className="font-accent text-white/75 text-sm sm:text-base mt-4 max-w-xl">
            {isEn
              ? 'Gourmet burger culture, kitchen recipes, menu highlights, and culinary guides from Istanbul.'
              : 'Gurme burger kültürü, mutfak reçetelerimiz, menü önerileri ve Gaziosmanpaşa lezzet rehberleri.'}
          </p>
        </div>
      </div>

      <section className="bg-taam-off-white section-padding">
        <div className="container-taam">
          {/* Kategori Filtreleri */}
          <div className="flex flex-wrap gap-2 mb-8">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-full font-accent text-xs font-bold transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-taam-blue text-white'
                    : 'bg-white border border-taam-tile text-taam-charcoal hover:border-taam-blue'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Yazı Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginated.map((post) => (
              <article
                key={post.slug}
                className="bg-white rounded-2xl border border-taam-tile overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md transition-shadow"
              >
                <div>
                  <Link to={toLocalizedPath(`/blog/${post.slug}`, lang)} className="block overflow-hidden h-52 bg-taam-off-white">
                    <img
                      src={post.image}
                      alt={post.imageAlt}
                      loading="lazy"
                      width={600}
                      height={400}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  </Link>
                  <div className="p-6">
                    <div className="flex items-center gap-3 text-[11px] font-accent text-taam-gray mb-2.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-taam-off-white text-taam-blue font-bold">
                        {post.category}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={12} /> {post.publishedAt}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} /> {post.readTimeMinutes} {isEn ? 'min' : 'dk'}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl text-taam-charcoal leading-tight mb-2.5">
                      <Link to={toLocalizedPath(`/blog/${post.slug}`, lang)} className="hover:text-taam-blue transition-colors">
                        {post.title}
                      </Link>
                    </h2>
                    <p className="font-accent text-xs text-taam-gray leading-relaxed line-clamp-3">
                      {post.directAnswer}
                    </p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <Link
                    to={toLocalizedPath(`/blog/${post.slug}`, lang)}
                    className="inline-flex items-center gap-1.5 font-accent text-xs font-bold text-taam-blue hover:text-taam-red transition-colors"
                  >
                    {isEn ? 'Read Article' : 'Yazıyı Oku'} <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Sayfalama */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setPage(num)}
                  className={`w-10 h-10 rounded-xl font-accent text-xs font-bold cursor-pointer ${
                    page === num
                      ? 'bg-taam-blue text-white'
                      : 'bg-white border border-taam-tile text-taam-charcoal hover:border-taam-blue'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

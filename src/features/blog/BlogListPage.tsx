import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import SEOHead from '@/components/seo/SEOHead';
import { getPublishedBlogPosts } from './posts';

const PAGE_SIZE = 6;

export default function BlogListPage() {
  const posts = useMemo(() => getPublishedBlogPosts(), []);
  const categories = useMemo(
    () => ['Tümü', ...Array.from(new Set(posts.map((p) => p.category)))],
    [posts]
  );

  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [page, setPage] = useState(1);

  const filtered = useMemo(
    () =>
      selectedCategory === 'Tümü'
        ? posts
        : posts.filter((p) => p.category === selectedCategory),
    [posts, selectedCategory]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <>
      <SEOHead
        title="TAAM Club Blog | Gurme Burger, Menü ve Gaziosmanpaşa Rehberleri"
        description="TAAM Club blog: Gaziosmanpaşa yeme-içme rehberi, gurme smash burger, 24 saat marinasyonlu çıtır tavuk, panuozzo ve ev yapımı sos hikâyeleri."
        canonicalPath="/blog"
        breadcrumbs={[
          { name: 'Ana Sayfa', item: '/' },
          { name: 'Blog', item: '/blog' },
        ]}
      />

      <div className="bg-taam-blue pt-24 pb-14 md:pt-32 md:pb-16 text-white">
        <div className="container-taam">
          <span className="font-accent text-white/60 text-xs uppercase tracking-widest block mb-2">
            — TAAM Club Dergi &amp; Rehber
          </span>
          <h1 className="text-display-lg text-white leading-none">Blog</h1>
          <p className="font-accent text-white/75 text-sm sm:text-base mt-4 max-w-xl">
            Gurme burger kültürü, mutfak reçetelerimiz, menü önerileri ve Gaziosmanpaşa lezzet rehberleri.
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
                  selectedCategory === cat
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
                  <Link to={`/blog/${post.slug}`} className="block overflow-hidden h-52 bg-taam-off-white">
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
                        <Clock size={12} /> {post.readTimeMinutes} dk
                      </span>
                    </div>
                    <h2 className="font-display text-2xl text-taam-charcoal leading-tight mb-2.5">
                      <Link to={`/blog/${post.slug}`} className="hover:text-taam-blue transition-colors">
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
                    to={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1.5 font-accent text-xs font-bold text-taam-blue hover:text-taam-red transition-colors"
                  >
                    Yazıyı Oku <ArrowRight size={14} />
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

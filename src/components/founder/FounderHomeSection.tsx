import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Award, BookOpen, Utensils } from 'lucide-react';
import { useLangStore } from '@/hooks/useLang';
import { toLocalizedPath } from '@/lib/langRoutes';

export default function FounderHomeSection() {
  const { lang } = useLangStore();

  return (
    <section
      className="bg-white section-padding border-t border-taam-tile overflow-hidden"
      aria-label={lang === 'tr' ? 'Kurucu Hakkında — Güzide Mertcan' : 'About the Founder — Güzide Mertcan'}
    >
      <div className="container-taam">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left: Editorial 3-Photo Collage */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6"
          >
            <div className="grid grid-cols-12 gap-3 sm:gap-4">
              {/* Main portrait */}
              <div className="col-span-7 rounded-2xl overflow-hidden border border-taam-tile shadow-sm aspect-[4/5] img-zoom">
                <img
                  src="/images/founder/guzide-mertcan-1.jpg"
                  alt="TAAM Club Kurucusu Güzide Mertcan"
                  loading="lazy"
                  width={600}
                  height={750}
                  className="zoom-target w-full h-full object-cover object-top"
                />
              </div>

              {/* Right stacked 2 photos */}
              <div className="col-span-5 flex flex-col gap-3 sm:gap-4">
                <div className="rounded-2xl overflow-hidden border border-taam-tile shadow-sm aspect-[4/3] img-zoom flex-1">
                  <img
                    src="/images/founder/guzide-mertcan-2.jpg"
                    alt="Güzide Mertcan portre"
                    loading="lazy"
                    width={500}
                    height={375}
                    className="zoom-target w-full h-full object-cover object-top"
                  />
                </div>
                <div className="rounded-2xl overflow-hidden border border-taam-tile shadow-sm aspect-[4/3] img-zoom flex-1">
                  <img
                    src="/images/founder/guzide-mertcan-3.jpg"
                    alt="Güzide Mertcan MasterChef mutfak"
                    loading="lazy"
                    width={500}
                    height={375}
                    className="zoom-target w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right: Editorial Story & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-10% 0px' }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="w-1 h-6 bg-taam-red" aria-hidden="true" />
              <span className="font-accent text-taam-blue text-xs font-semibold uppercase tracking-widest">
                {lang === 'tr' ? 'Kurucu Hakkında' : 'About The Founder'}
              </span>
            </div>

            <h2 className="text-display-md text-taam-charcoal leading-none">
              Güzide Mertcan
            </h2>

            <p className="font-accent text-taam-gray text-sm sm:text-base leading-relaxed">
              {lang === 'tr'
                ? "2 Nisan 1988 İzmir doğumlu Güzide Mertcan, TV8 MasterChef Türkiye 2019 sezonunu üçüncü sırada tamamlayarak geniş kitlelerce tanındı. Mutfak tutkusunu İstanbul Gaziosmanpaşa'da gastro-market, restoran ve cafe & bakery konseptlerini bir araya getiren TAAM Club ile gerçeğe dönüştürdü."
                : 'Born in Izmir in 1988, Güzide Mertcan rose to prominence by finishing third on MasterChef Turkey 2019. She brought her culinary vision to life with TAAM Club in Gaziosmanpaşa, Istanbul — uniting gourmet smash burgers, crispy chicken, artisan pizzas, and handcrafted desserts.'}
            </p>

            {/* Key highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-taam-off-white border border-taam-tile">
                <Award size={18} className="text-taam-blue mb-1.5" />
                <div className="font-accent font-semibold text-xs text-taam-charcoal">MasterChef 2019</div>
                <div className="font-accent text-xs text-taam-gray mt-0.5">
                  {lang === 'tr' ? '3. Derece & All Star' : '3rd Place & All Star'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-taam-off-white border border-taam-tile">
                <Utensils size={18} className="text-taam-blue mb-1.5" />
                <div className="font-accent font-semibold text-xs text-taam-charcoal">TAAM Club</div>
                <div className="font-accent text-xs text-taam-gray mt-0.5">
                  {lang === 'tr' ? 'Gaziosmanpaşa / TEM Cadde' : 'Gaziosmanpaşa, Istanbul'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-taam-off-white border border-taam-tile">
                <BookOpen size={18} className="text-taam-blue mb-1.5" />
                <div className="font-accent font-semibold text-xs text-taam-charcoal">
                  {lang === 'tr' ? 'İlk Romanı' : 'Debut Novel'}
                </div>
                <div className="font-accent text-xs text-taam-gray mt-0.5">Bal Kabaklı Cheesecake</div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={toLocalizedPath('/guzide-mertcan-kimdir', lang)}
                className="btn-taam btn-taam-primary text-sm px-6 py-3.5 group inline-flex items-center gap-2"
              >
                {lang === 'tr' ? 'Güzide Mertcan Kimdir?' : 'Who Is Güzide Mertcan?'}
                <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to={toLocalizedPath('/kurucu-hakkinda', lang)}
                className="btn-taam btn-taam-outline text-sm px-5 py-3.5 inline-flex items-center gap-2"
              >
                {lang === 'tr' ? 'Kurucu Hikâyesi' : 'Founder Story'}
              </Link>
              <a
                href="https://www.instagram.com/guzidemertcan/?hl=tr"
                target="_blank"
                rel="noopener noreferrer"
                className="font-accent text-xs font-semibold text-taam-blue hover:underline inline-flex items-center gap-1 ml-1"
              >
                @guzidemertcan <ArrowUpRight size={13} />
              </a>
              <a
                href="https://www.youtube.com/@Guzide_Mertcan"
                target="_blank"
                rel="noopener noreferrer"
                className="font-accent text-xs font-semibold text-taam-blue hover:underline inline-flex items-center gap-1"
              >
                YouTube <ArrowUpRight size={13} />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

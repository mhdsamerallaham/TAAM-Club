import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Layout from '@/components/layout/Layout';
import HomePage from '@/pages/HomePage';
import { STAFF_PORTAL_PATH, KIOSK_PATH } from '@/features/staff/config';

// Lazy-loaded routes for optimal bundle splitting
const MenuPage = lazy(() => import('@/pages/MenuPage'));
const AboutPage = lazy(() => import('@/pages/AboutPage'));
const ContactPage = lazy(() => import('@/pages/ContactPage'));
const CareerPage = lazy(() => import('@/pages/CareerPage'));
const FranchisePage = lazy(() => import('@/pages/FranchisePage'));
const AdminPage = lazy(() => import('@/pages/AdminPage'));
const ReservationLandingPage = lazy(() => import('@/features/reservation/ReservationLandingPage'));
const ReservationStatusPage = lazy(() => import('@/features/reservation/ReservationStatusPage'));
const BlogListPage = lazy(() => import('@/features/blog/BlogListPage'));
const BlogPostPage = lazy(() => import('@/features/blog/BlogPostPage'));
const LocationGuidePage = lazy(() =>
  import('@/features/seo-pages/SeoLandingPages').then((m) => ({ default: m.LocationGuidePage })),
);
const GaziosmanpasaPage = lazy(() =>
  import('@/features/seo-pages/SeoLandingPages').then((m) => ({ default: m.GaziosmanpasaPage })),
);
const MasterchefGuzideWherePage = lazy(() =>
  import('@/features/seo-pages/SeoLandingPages').then((m) => ({ default: m.MasterchefGuzideWherePage })),
);
const GuzideMertcanPage = lazy(() =>
  import('@/features/seo-pages/SeoLandingPages').then((m) => ({ default: m.GuzideMertcanPage })),
);
const BrandFactsPage = lazy(() =>
  import('@/features/seo-pages/SeoLandingPages').then((m) => ({ default: m.BrandFactsPage })),
);
const EnglishRestaurantPage = lazy(() =>
  import('@/features/seo-pages/SeoLandingPages').then((m) => ({ default: m.EnglishRestaurantPage })),
);
const FounderAboutPage = lazy(() =>
  import('@/features/seo-pages/FounderPages').then((m) => ({ default: m.FounderAboutPage })),
);
const FounderBiographyPage = lazy(() =>
  import('@/features/seo-pages/FounderPages').then((m) => ({ default: m.FounderBiographyPage })),
);
const StaffPortalPage = lazy(() => import('@/features/staff/StaffPortalPage'));
const KioskPage = lazy(() => import('@/features/staff/KioskPage'));
const MenuCategoryPage = lazy(() => import('@/features/seo-pages/MenuCategoryPage'));
const OnlineOrderPage = lazy(() => import('@/features/seo-pages/OnlineOrderPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));

// Initialize i18n
import '@/i18n';

function PageFallback() {
  return (
    <div className="min-h-screen bg-taam-off-white flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-taam-blue border-t-transparent rounded-full animate-spin" aria-label="Yükleniyor" />
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public routes wrapped in Layout */}
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/menu" element={<MenuPage />} />
              <Route path="/menu/:categorySlug" element={<MenuCategoryPage />} />
              <Route path="/online-siparis" element={<OnlineOrderPage />} />
              <Route path="/siparis" element={<OnlineOrderPage />} />
              <Route path="/en/menu" element={<MenuPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/en/about" element={<AboutPage />} />
              <Route path="/careers" element={<CareerPage />} />
              <Route path="/kariyer" element={<CareerPage />} />
              <Route path="/franchise" element={<FranchisePage />} />
              <Route path="/franchise-basvuru" element={<FranchisePage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/en/contact" element={<ContactPage />} />
              <Route path="/iletisim-ulasim" element={<LocationGuidePage />} />
              <Route path="/nerede" element={<LocationGuidePage />} />
              <Route path="/gaziosmanpasa-burger-restaurant" element={<GaziosmanpasaPage />} />
              <Route path="/masterchef-guzide-restorani-nerede" element={<MasterchefGuzideWherePage />} />
              <Route path="/guzide-mertcan" element={<GuzideMertcanPage />} />
              <Route path="/kurucu-hakkinda" element={<FounderAboutPage />} />
              <Route path="/guzide-mertcan-kimdir" element={<FounderBiographyPage />} />
              <Route path="/hakkimizda" element={<BrandFactsPage />} />
              <Route path="/taam-club-nedir" element={<BrandFactsPage />} />
              <Route path="/en" element={<EnglishRestaurantPage />} />
              <Route path="/restaurant" element={<EnglishRestaurantPage />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogPostPage />} />
              <Route path="/rezervasyon" element={<ReservationLandingPage />} />
              <Route path="/reservation" element={<ReservationLandingPage />} />
              <Route path="/rezervasyon-sorgula" element={<ReservationStatusPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Admin – standalone (own layout) */}
            <Route path="/admin" element={<AdminPage />} />

            {/* Gizli Personel Portalı & İşletme QR Oluşturucu – ana Layout dışında izole */}
            <Route path={STAFF_PORTAL_PATH} element={<StaffPortalPage />} />
            <Route path="/personel-portali" element={<StaffPortalPage />} />
            <Route path="/personel-portalı" element={<StaffPortalPage />} />
            <Route path={KIOSK_PATH} element={<KioskPage />} />
            <Route path="/qr-olusturucu" element={<KioskPage />} />
            <Route path="/qr-oluşturucu" element={<KioskPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </HelmetProvider>
  );
}

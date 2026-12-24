import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import Layout from '@/components/layout/Layout';
import HomePage from '@/pages/HomePage';
import { STAFF_PORTAL_PATH, KIOSK_PATH } from '@/features/staff/config';
import { useLangStore } from '@/hooks/useLang';
import { isEnglishPath } from '@/lib/langRoutes';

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
const MealCardsHubPage = lazy(() =>
  import('@/features/seo-pages/MealCardPages').then((m) => ({ default: m.MealCardsHubPage })),
);
const MealCardDetailPage = lazy(() =>
  import('@/features/seo-pages/MealCardPages').then((m) => ({ default: m.MealCardDetailPage })),
);
const StorePage = lazy(() => import('@/features/store/StorePage'));
const StoreProductDetailPage = lazy(() => import('@/features/store/StoreProductDetailPage'));
const CheckoutPage = lazy(() => import('@/features/store/CheckoutPage'));
const OrderTrackingPage = lazy(() => import('@/features/store/OrderTrackingPage'));
const DistanceSalesPage = lazy(() =>
  import('@/features/store/StoreLegalPages').then((m) => ({ default: m.DistanceSalesPage })),
);
const PreInfoFormPage = lazy(() =>
  import('@/features/store/StoreLegalPages').then((m) => ({ default: m.PreInfoFormPage })),
);
const ReturnDeliveryPolicyPage = lazy(() =>
  import('@/features/store/StoreLegalPages').then((m) => ({ default: m.ReturnDeliveryPolicyPage })),
);
const PrivacyKvkkPage = lazy(() =>
  import('@/features/store/StoreLegalPages').then((m) => ({ default: m.PrivacyKvkkPage })),
);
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

function RouteLangSync() {
  const { pathname, search } = useLocation();
  const lang = useLangStore((s) => s.lang);
  const setLang = useLangStore((s) => s.setLang);
  const didMount = useRef(false);

  useEffect(() => {
    const targetLang = isEnglishPath(pathname) ? 'en' : 'tr';
    if (lang !== targetLang) {
      setLang(targetLang);
    }
  }, [pathname, lang, setLang]);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    const w = window as Window & { gtag?: (...args: unknown[]) => void };
    if (typeof w.gtag === 'function') {
      w.gtag('event', 'page_view', {
        page_path: `${pathname}${search}`,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  }, [pathname, search]);

  return null;
}

export default function App() {
  return (
    <HelmetProvider>
      <BrowserRouter>
        <RouteLangSync />
        <ScrollToTop />
        <Suspense fallback={<PageFallback />}>
          <Routes>
            {/* Public routes wrapped in Layout (TR + /<page>/en canonical EN routes) */}
            <Route element={<Layout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/en" element={<HomePage />} />

              <Route path="/menu" element={<MenuPage />} />
              <Route path="/menu/en" element={<MenuPage />} />
              <Route path="/en/menu" element={<MenuPage />} />

              <Route path="/menu/:categorySlug" element={<MenuCategoryPage />} />
              <Route path="/menu/:categorySlug/en" element={<MenuCategoryPage />} />

              <Route path="/online-siparis" element={<OnlineOrderPage />} />
              <Route path="/online-siparis/en" element={<OnlineOrderPage />} />
              <Route path="/siparis" element={<OnlineOrderPage />} />
              <Route path="/siparis/en" element={<OnlineOrderPage />} />

              <Route path="/yemek-kartlari" element={<MealCardsHubPage />} />
              <Route path="/yemek-kartlari/en" element={<MealCardsHubPage />} />
              <Route path="/yemek-kartlari/:cardSlug" element={<MealCardDetailPage />} />
              <Route path="/yemek-kartlari/:cardSlug/en" element={<MealCardDetailPage />} />

              <Route path="/about" element={<AboutPage />} />
              <Route path="/about/en" element={<AboutPage />} />
              <Route path="/en/about" element={<AboutPage />} />

              <Route path="/careers" element={<CareerPage />} />
              <Route path="/careers/en" element={<CareerPage />} />
              <Route path="/kariyer" element={<CareerPage />} />
              <Route path="/kariyer/en" element={<CareerPage />} />

              <Route path="/franchise" element={<FranchisePage />} />
              <Route path="/franchise/en" element={<FranchisePage />} />
              <Route path="/franchise-basvuru" element={<FranchisePage />} />
              <Route path="/franchise-basvuru/en" element={<FranchisePage />} />

              <Route path="/contact" element={<ContactPage />} />
              <Route path="/contact/en" element={<ContactPage />} />
              <Route path="/en/contact" element={<ContactPage />} />

              <Route path="/iletisim-ulasim" element={<LocationGuidePage />} />
              <Route path="/iletisim-ulasim/en" element={<LocationGuidePage />} />
              <Route path="/nerede" element={<LocationGuidePage />} />
              <Route path="/nerede/en" element={<LocationGuidePage />} />

              <Route path="/gaziosmanpasa-burger-restaurant" element={<GaziosmanpasaPage />} />
              <Route path="/gaziosmanpasa-burger-restaurant/en" element={<GaziosmanpasaPage />} />

              <Route path="/masterchef-guzide-restorani-nerede" element={<MasterchefGuzideWherePage />} />
              <Route path="/masterchef-guzide-restorani-nerede/en" element={<MasterchefGuzideWherePage />} />

              <Route path="/guzide-mertcan" element={<GuzideMertcanPage />} />
              <Route path="/kurucu-hakkinda" element={<FounderAboutPage />} />
              <Route path="/kurucu-hakkinda/en" element={<FounderAboutPage />} />
              <Route path="/guzide-mertcan-kimdir" element={<FounderBiographyPage />} />
              <Route path="/guzide-mertcan-kimdir/en" element={<FounderBiographyPage />} />

              <Route path="/hakkimizda" element={<BrandFactsPage />} />
              <Route path="/hakkimizda/en" element={<BrandFactsPage />} />
              <Route path="/taam-club-nedir" element={<BrandFactsPage />} />
              <Route path="/taam-club-nedir/en" element={<BrandFactsPage />} />

              <Route path="/restaurant" element={<EnglishRestaurantPage />} />
              <Route path="/restaurant/en" element={<EnglishRestaurantPage />} />

              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/blog/en" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogPostPage />} />
              <Route path="/blog/:slug/en" element={<BlogPostPage />} />

              <Route path="/rezervasyon" element={<ReservationLandingPage />} />
              <Route path="/rezervasyon/en" element={<ReservationLandingPage />} />
              <Route path="/reservation" element={<ReservationLandingPage />} />
              <Route path="/reservation/en" element={<ReservationLandingPage />} />
              <Route path="/rezervasyon-sorgula" element={<ReservationStatusPage />} />
              <Route path="/rezervasyon-sorgula/en" element={<ReservationStatusPage />} />

              {/* Gastro-Market E-Ticaret & Yasal Sözleşmeler (STORE_PUBLIC_ENABLED=false iken unlisted / noindex) */}
              <Route path="/magaza" element={<StorePage />} />
              <Route path="/magaza/en" element={<StorePage />} />
              <Route path="/magaza/kategori/:categorySlug" element={<StorePage />} />
              <Route path="/magaza/kategori/:categorySlug/en" element={<StorePage />} />
              <Route path="/magaza/:slug" element={<StoreProductDetailPage />} />
              <Route path="/magaza/:slug/en" element={<StoreProductDetailPage />} />
              <Route path="/sepet" element={<CheckoutPage />} />
              <Route path="/sepet/en" element={<CheckoutPage />} />
              <Route path="/siparis-takip" element={<OrderTrackingPage />} />
              <Route path="/siparis-takip/en" element={<OrderTrackingPage />} />
              <Route path="/mesafeli-satis-sozlesmesi" element={<DistanceSalesPage />} />
              <Route path="/mesafeli-satis-sozlesmesi/en" element={<DistanceSalesPage />} />
              <Route path="/on-bilgilendirme-formu" element={<PreInfoFormPage />} />
              <Route path="/on-bilgilendirme-formu/en" element={<PreInfoFormPage />} />
              <Route path="/iptal-ve-iade-kosullari" element={<ReturnDeliveryPolicyPage />} />
              <Route path="/iptal-ve-iade-kosullari/en" element={<ReturnDeliveryPolicyPage />} />
              <Route path="/gizlilik-ve-kvkk" element={<PrivacyKvkkPage />} />
              <Route path="/gizlilik-ve-kvkk/en" element={<PrivacyKvkkPage />} />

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

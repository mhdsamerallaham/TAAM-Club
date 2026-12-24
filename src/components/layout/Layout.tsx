import { lazy, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '@/components/navigation/Navbar';
import Footer from '@/components/layout/Footer';
import ReservationModal from '@/features/reservation/ReservationModal';
import ReservationTriggerFab from '@/features/reservation/ReservationTriggerFab';
import { STORE_PUBLIC_ENABLED, isStoreRoute } from '@/features/store/config';

const CartDrawer = lazy(() => import('@/features/store/CartDrawer'));

export default function Layout() {
  const { pathname } = useLocation();
  const showStoreCart = STORE_PUBLIC_ENABLED || isStoreRoute(pathname);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1" role="main">
        <Outlet />
      </main>
      <Footer />
      <ReservationTriggerFab />
      <ReservationModal />
      {showStoreCart && (
        <Suspense fallback={null}>
          <CartDrawer />
        </Suspense>
      )}
    </div>
  );
}

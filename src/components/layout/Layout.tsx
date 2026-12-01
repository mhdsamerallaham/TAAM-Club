import { Outlet } from 'react-router-dom';
import Navbar from '@/components/navigation/Navbar';
import Footer from '@/components/layout/Footer';
import ReservationModal from '@/features/reservation/ReservationModal';
import ReservationTriggerFab from '@/features/reservation/ReservationTriggerFab';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main id="main-content" className="flex-1" role="main">
        <Outlet />
      </main>
      <Footer />
      <ReservationTriggerFab />
      <ReservationModal />
    </div>
  );
}

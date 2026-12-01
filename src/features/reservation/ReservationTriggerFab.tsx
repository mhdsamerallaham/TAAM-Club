import { CalendarCheck } from 'lucide-react';
import { RESERVATIONS_PUBLIC_ENABLED } from './config';
import { useReservationModalStore } from './store';
import './reservation.css';

export default function ReservationTriggerFab() {
  const isOpen = useReservationModalStore((s) => s.isOpen);
  const openModal = useReservationModalStore((s) => s.openModal);

  if (!RESERVATIONS_PUBLIC_ENABLED || isOpen) return null;

  return (
    <button
      type="button"
      onClick={openModal}
      className="rz-mobile-fab md:hidden"
      aria-label="Masa rezervasyonu yap"
    >
      <span className="rz-fab-dot" aria-hidden="true" />
      <CalendarCheck size={16} />
      <span>Rezervasyon</span>
    </button>
  );
}

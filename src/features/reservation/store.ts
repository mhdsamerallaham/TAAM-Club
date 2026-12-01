import { create } from 'zustand';

interface ReservationModalState {
  isOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
}

export const useReservationModalStore = create<ReservationModalState>((set) => ({
  isOpen: false,
  openModal: () => set({ isOpen: true }),
  closeModal: () => set({ isOpen: false }),
}));

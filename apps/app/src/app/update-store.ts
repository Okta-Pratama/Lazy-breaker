import { create } from 'zustand';

interface UpdateState {
  /** Memasang versi baru lalu memuat ulang halaman; `null` = tidak ada versi baru. */
  apply: (() => void) | null;
  offer: (apply: () => void) => void;
  dismiss: () => void;
}

export const useUpdateStore = create<UpdateState>()((set) => ({
  apply: null,
  offer: (apply) => set({ apply }),
  dismiss: () => set({ apply: null }),
}));

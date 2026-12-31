import { create } from 'zustand';

/** Panel di samping sidebar. Dibuka loncengnya, jadi keadaannya tidak milik satu halaman. */
export const useNoticePanel = create<{ open: boolean; setOpen: (open: boolean) => void }>()(
  (set) => ({ open: false, setOpen: (open) => set({ open }) }),
);

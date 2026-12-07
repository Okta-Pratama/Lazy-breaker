import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/app/stores/ui-store';

interface ActiveSpaceState {
  /** Ruang yang dipilih di pemilih ruang. null = Ruang Pribadi. */
  activeSpaceId: string | null;
  setActiveSpace: (spaceId: string | null) => void;
}

/**
 * Ruang aktif diingat per perangkat (11-fitur-tim §3). Bila ruang itu tidak lagi bisa dibuka
 * (keluar, dihapus, akun lain), `useActiveSpace` kembali ke Ruang Pribadi.
 */
export const useActiveSpaceStore = create<ActiveSpaceState>()(
  persist(
    (set) => ({
      activeSpaceId: null,
      setActiveSpace: (activeSpaceId) => set({ activeSpaceId }),
    }),
    { name: 'lb-space', storage: createJSONStorage(() => safeLocalStorage) },
  ),
);

import { create } from 'zustand';

interface SearchState {
  /** Kata kuncinya; `null` = lembar tertutup. */
  query: string | null;
  setQuery: (query: string | null) => void;
}

/** Lembar Cari dibuka dari sidebar, Hari Ini, dan pintasan, jadi keadaannya tidak milik satu halaman. */
export const useSearchStore = create<SearchState>()((set) => ({
  query: null,
  setQuery: (query) => set({ query }),
}));

export const openSearch = () => useSearchStore.getState().setQuery('');

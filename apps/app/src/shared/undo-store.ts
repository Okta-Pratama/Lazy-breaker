import { create } from 'zustand';

export interface UndoEntry {
  message: string;
  /** Kosong untuk yang memang tidak bisa ditarik kembali; pesannya tetap tampil sebentar. */
  undo?: (() => Promise<void>) | undefined;
  /** Dijalankan bila tidak diurungkan (mis. membuang file papan dari server). */
  onExpire?: (() => void) | undefined;
}

interface UndoState {
  current: (UndoEntry & { id: number }) | null;
  show: (entry: UndoEntry) => void;
  undo: () => Promise<void>;
  /** `id` mencegah pengatur waktu lama menutup pesan yang lebih baru. */
  expire: (id: number) => void;
}

let nextId = 0;

/** Satu pesan pada satu waktu, biasanya beserta "Urungkan"; yang baru menggantikan yang lama. */
export const useUndoStore = create<UndoState>()((set, get) => ({
  current: null,
  show: (entry) => {
    get().current?.onExpire?.();
    nextId += 1;
    set({ current: { ...entry, id: nextId } });
  },
  undo: async () => {
    const entry = get().current;
    set({ current: null });
    await entry?.undo?.();
  },
  expire: (id) => {
    const entry = get().current;
    if (entry?.id !== id) return;
    set({ current: null });
    entry.onExpire?.();
  },
}));

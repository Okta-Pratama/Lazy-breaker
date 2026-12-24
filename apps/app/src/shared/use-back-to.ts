import { useLocation } from 'react-router';

/** Dibawa tautan ke halaman yang bisa dibuka dari dua tempat, supaya tombol Kembali tidak nyasar. */
export interface BackState {
  back: string;
}

/** Tujuan tombol Kembali: halaman yang membuka, atau `fallback` bila dibuka langsung. */
export function useBackTo(fallback: string): string {
  const state: unknown = useLocation().state;
  if (typeof state !== 'object' || state === null || !('back' in state)) return fallback;
  return typeof state.back === 'string' ? state.back : fallback;
}

import { useLocation } from 'react-router';

/** Dibawa tautan ke halaman yang bisa dibuka dari dua tempat, supaya tombol Kembali tidak nyasar. */
export interface BackState {
  back: string;
}

/** Asal halaman ini. Teruskan ke halaman lanjutannya, supaya dari sana pun pulangnya tetap benar. */
export function useBackState(): BackState | undefined {
  const state: unknown = useLocation().state;
  if (typeof state !== 'object' || state === null || !('back' in state)) return undefined;
  return typeof state.back === 'string' ? { back: state.back } : undefined;
}

/** Tujuan tombol Kembali: halaman yang membuka, atau `fallback` bila dibuka langsung. */
export function useBackTo(fallback: string): string {
  return useBackState()?.back ?? fallback;
}

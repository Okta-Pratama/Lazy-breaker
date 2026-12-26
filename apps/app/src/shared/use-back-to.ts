import { useLocation } from 'react-router';

/** Dibawa tautan ke halaman yang bisa dibuka dari dua tempat, supaya tombol Kembali tidak nyasar. */
export interface BackState {
  back: string;
  /** Asal halaman `back` itu sendiri, supaya dari sana pun pulangnya tetap benar. */
  origin?: BackState | undefined;
  /** Tujuan setelah formulirnya benar-benar disimpan, bila berbeda dari `back`. */
  saved?: string | undefined;
}

function read(state: unknown): BackState | undefined {
  if (typeof state !== 'object' || state === null || !('back' in state)) return undefined;
  if (typeof state.back !== 'string') return undefined;
  const origin = 'origin' in state ? read(state.origin) : undefined;
  const saved = 'saved' in state && typeof state.saved === 'string' ? state.saved : undefined;
  return { back: state.back, ...(origin ? { origin } : {}), ...(saved ? { saved } : {}) };
}

/** Asal halaman ini. Teruskan ke halaman lanjutannya, supaya dari sana pun pulangnya tetap benar. */
export function useBackState(): BackState | undefined {
  return read(useLocation().state);
}

/** Tujuan tombol Kembali: halaman yang membuka, atau `fallback` bila dibuka langsung. */
export function useBackTo(fallback: string): string {
  return useBackState()?.back ?? fallback;
}

/** Tempat alurnya dimulai: tujuan setelah formulir yang berlapis disimpan. */
export function startOf(state: BackState): string {
  return state.origin ? startOf(state.origin) : state.back;
}

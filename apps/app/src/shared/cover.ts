import type { Cover } from '@lazy-breaker/core';

/** Motif sampul profil dan buku; kelasnya di `index.css`. Tulisan di atasnya ikut warnanya. */
export const COVER_CLASS: Record<Cover, string> = {
  charcoal: 'cover-charcoal',
  paper: 'cover-paper',
  sky: 'cover-sky',
  slate: 'cover-slate',
};

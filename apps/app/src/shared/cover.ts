import type { Cover } from '@lazy-breaker/core';

/** Motif sampul profil dan bacaan; kelasnya di `index.css`. Tulisan di atasnya ikut warnanya. */
export const COVER_CLASS: Record<Cover, string> = {
  charcoal: 'cover-charcoal',
  paper: 'cover-paper',
  sky: 'cover-sky',
  slate: 'cover-slate',
};

/** Sampul buku buatan sendiri; warna tulisannya ikut di kelasnya. */
export const BOOK_CLASS: Record<Cover, string> = {
  charcoal: 'book-charcoal',
  paper: 'book-paper',
  sky: 'book-sky',
  slate: 'book-slate',
};

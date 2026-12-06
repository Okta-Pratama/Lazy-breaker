// Lazy Breaker: deklarasi tipe untuk epubcfi.js upstream. Lihat README.md.

export const isCFI: RegExp;
/** Urutan dua CFI di dalam buku: negatif = `a` lebih dulu. Rentang dibandingkan dari awalnya. */
export function compare(a: string, b: string): number;
/** Titik awal (atau akhir jika `toEnd`) dari CFI rentang. */
export function collapse(cfi: string, toEnd?: boolean): string;

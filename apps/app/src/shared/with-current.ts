/** Pilihan angka berurutan; nilai tersimpan di luar daftar (versi lama) tetap bisa dipilih. */
export const withCurrent = (list: readonly number[], current: number): readonly number[] =>
  list.includes(current) ? list : [...list, current].sort((a, b) => a - b);

/**
 * Kolom papan berlatar tipis dengan kartu putih di dalamnya (About #274): bersusun selebar layar di
 * HP, berjajar di layar lebar. Tingginya di sana dibatasi, supaya isian "Tambah tugas" tidak pernah
 * di bawah layar.
 */
export const COLUMN_CLASS =
  'flex min-w-0 flex-col rounded-xl bg-secondary/70 dark:bg-black/20 px-2 pb-2 sm:max-h-[calc(100dvh-10rem)] sm:min-w-64 sm:flex-1 sm:basis-0';

/** Tepi bawahnya memudar selama masih ada tugas di bawahnya (T28). */
export const COLUMN_LIST_CLASS =
  'flex flex-col gap-2 pb-1 sm:-mx-2 sm:overflow-y-auto sm:[mask-image:linear-gradient(to_bottom,black_calc(100%-1.25rem),transparent)] sm:px-2 sm:pb-5';

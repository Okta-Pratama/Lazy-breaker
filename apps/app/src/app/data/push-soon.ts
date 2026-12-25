/** Tunggu sebentar setelah perubahan terakhir, supaya beberapa ketukan menjadi satu kiriman. */
export const CALM_MS = 2_000;
/** Selama pengguna terus mengetik, kiriman tetap berangkat paling lambat sekian. */
export const LONGEST_MS = 15_000;

export interface PushSoon {
  /** Ada isi baru yang perlu dikirim. */
  changed: () => void;
  /** Kirim sekarang juga bila ada yang ditunggu (mis. aplikasi ditinggalkan). */
  flush: () => void;
  stop: () => void;
}

/**
 * Mengirim perubahan sesaat setelah pengguna berhenti mengubah, bukan menunggu putaran 30 detik
 * (About #199): tanpa ini, yang diisi di HP belum ada saat laptop dibuka semenit kemudian.
 */
export function createPushSoon(send: () => void): PushSoon {
  let calm: ReturnType<typeof setTimeout> | undefined;
  let longest: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(calm);
    clearTimeout(longest);
    calm = undefined;
    longest = undefined;
  };
  const flush = () => {
    if (longest === undefined) return;
    stop();
    send();
  };
  return {
    changed() {
      clearTimeout(calm);
      calm = setTimeout(flush, CALM_MS);
      longest ??= setTimeout(flush, LONGEST_MS);
    },
    flush,
    stop,
  };
}

import { useState } from 'react';

/**
 * Radix hanya mengembalikan fokus ke `Trigger`, sedangkan lembar dan kotak pertanyaan di aplikasi ini
 * dibuka lewat keadaan atau alamat. Tanpa ini, menutupnya melempar pengguna keyboard dan pembaca layar
 * ke awal halaman. Dipakai di komponen yang baru dipasang saat lembarnya terbuka.
 */
export function useReturnFocus() {
  // Dibaca saat pertama digambar: sesudah itu `autoFocus` di dalam lembar sudah memindahkan fokus.
  const [opener] = useState(() => document.activeElement);
  return (event: Event) => {
    if (!(opener instanceof HTMLElement) || opener === document.body || !opener.isConnected) return;
    // Di layar sentuh, kembali ke isian berarti papan ketiknya muncul lagi.
    if (
      opener.matches('input, textarea, [contenteditable]') &&
      window.matchMedia('(pointer: coarse)').matches
    ) {
      return;
    }
    event.preventDefault();
    opener.focus({ preventScroll: true });
  };
}

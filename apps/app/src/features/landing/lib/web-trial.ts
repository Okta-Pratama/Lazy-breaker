/** Penanda bahwa pengunjung web sudah memilih "Coba via web", agar landing tidak muncul lagi. */
const KEY = 'lb-web-trial';

export function hasStartedWebTrial(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    // Mode privat / penyimpanan diblokir: tampilkan landing saja.
    return false;
  }
}

export function startWebTrial(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Tidak bisa diingat; pengunjung cukup menekan tombol lagi lain kali.
  }
}

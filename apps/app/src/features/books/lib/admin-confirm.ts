/**
 * Kapan admin terakhir memasukkan password di perangkat ini (About #64). Server memeriksa hal
 * yang sama lewat klaim `amr` di JWT dengan batas 15 menit; aplikasi meminta ulang sedikit lebih
 * awal (14 menit) supaya tidak ada aksi yang ditolak tepat di batas waktu.
 */
export const ADMIN_CONFIRM_MS = 14 * 60 * 1000;

let confirmed: { userId: string; at: number } | null = null;

// Waktu dibaca di sini (bukan di komponen) supaya fungsi render tetap murni.
export function isAdminConfirmed(userId: string, now = Date.now()): boolean {
  return confirmed?.userId === userId && now - confirmed.at < ADMIN_CONFIRM_MS;
}

export function markAdminConfirmed(userId: string, now = Date.now()): void {
  confirmed = { userId, at: now };
}

/** Dipanggil saat server tetap menolak (mis. sesi diganti) dan di tes. */
export function forgetAdminConfirmation(): void {
  confirmed = null;
}

/**
 * Warna bawaan jenis aktivitas tersimpan sebagai hex cerah di database. Saat tampil, warna itu
 * dipetakan ke token `--series-*` yang redup dan mengikuti tema (About #161). Warna yang dipilih
 * sendiri oleh pengguna dipakai apa adanya, dan data tersimpan tidak diubah.
 */
const DEFAULT_COLORS: Readonly<Record<string, string>> = {
  '#2563eb': 'blue', // Membaca
  '#7c3aed': 'violet', // Ngoding
  '#0891b2': 'aqua', // Belajar
  '#ea580c': 'orange', // Bekerja
  '#16a34a': 'green', // Olahraga
  '#db2777': 'magenta', // Menulis
  '#64748b': 'neutral', // Lainnya
};

export function activityColor(color: string | null | undefined): string {
  if (!color) return 'var(--series-neutral)';
  const slot = DEFAULT_COLORS[color.toLowerCase()];
  return slot ? `var(--series-${slot})` : color;
}

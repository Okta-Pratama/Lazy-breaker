/** File yang dibuat aplikasi untuk disimpan pengguna (ekspor whiteboard, CSV statistik). */
export interface ExportFile {
  /** Nama file lengkap dengan ekstensi, mis. "Rencana Mingguan.png". */
  name: string;
  mimeType: string;
  data: Blob;
}

/**
 * - `saved`: tersimpan (web: diunduh; Windows: ditulis ke lokasi pilihan pengguna).
 * - `shared`: lembar bagikan Android terbuka; pengguna memilih tujuan (Drive, WhatsApp, …).
 * - `cancelled`: pengguna menutup dialog tanpa memilih.
 */
export type ExportResult = 'saved' | 'shared' | 'cancelled';

/**
 * Menyimpan file ke luar aplikasi. Web: unduhan browser. Android: share sheet (WebView tidak
 * bisa mengunduh blob). Windows: dialog "Simpan sebagai", hanya file yang dipilih yang ditulis.
 */
export interface FileExportPort {
  save(file: ExportFile): Promise<ExportResult>;
}

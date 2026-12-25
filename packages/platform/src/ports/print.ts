/** Cetak halaman yang sedang tampil, atau simpan sebagai PDF lewat dialog cetak perangkat. */
export interface PrintPort {
  print(title: string): Promise<void>;
}

import type { LbSupabaseClient } from './supabase-client';

export const NOTEBOOK_FILES_BUCKET = 'notebook-files';

/** Gambar di buku sendiri. Bucket privat: hanya anggota ruang bukunya, menulis untuk Penyunting ke atas. */
export interface NotebookFileStorage {
  upload(path: string, file: Blob): Promise<void>;
  download(path: string): Promise<Blob>;
}

/** Lampiran tugas: caranya sama dengan gambar buku, hanya beda bucket. */
export const CARD_FILES_BUCKET = 'card-files';
/** Nota catatan uang tim (About #251). */
export const SPACE_RECEIPTS_BUCKET = 'space-receipts';

export class SupabaseNotebookFiles implements NotebookFileStorage {
  constructor(
    private readonly client: LbSupabaseClient,
    private readonly bucket: string = NOTEBOOK_FILES_BUCKET,
  ) {}

  async upload(path: string, file: Blob): Promise<void> {
    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(path, file, { contentType: file.type });
    // Sudah terkirim sebelumnya tetapi jawabannya tidak sampai: isinya sama karena namanya acak.
    if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(error.message);
  }

  async download(path: string): Promise<Blob> {
    const { data, error } = await this.client.storage.from(this.bucket).download(path);
    if (error) throw new Error(error.message);
    return data;
  }
}

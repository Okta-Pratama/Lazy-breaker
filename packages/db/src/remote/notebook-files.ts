import type { LbSupabaseClient } from './supabase-client';

export const NOTEBOOK_FILES_BUCKET = 'notebook-files';

/** Gambar di buku sendiri. Bucket privat: hanya anggota ruang bukunya, menulis untuk Penyunting ke atas. */
export interface NotebookFileStorage {
  upload(path: string, file: Blob): Promise<void>;
  download(path: string): Promise<Blob>;
}

export class SupabaseNotebookFiles implements NotebookFileStorage {
  constructor(private readonly client: LbSupabaseClient) {}

  async upload(path: string, file: Blob): Promise<void> {
    const { error } = await this.client.storage
      .from(NOTEBOOK_FILES_BUCKET)
      .upload(path, file, { contentType: file.type });
    // Sudah terkirim sebelumnya tetapi jawabannya tidak sampai: isinya sama karena namanya acak.
    if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(error.message);
  }

  async download(path: string): Promise<Blob> {
    const { data, error } = await this.client.storage.from(NOTEBOOK_FILES_BUCKET).download(path);
    if (error) throw new Error(error.message);
    return data;
  }
}

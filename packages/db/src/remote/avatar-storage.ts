import type { LbSupabaseClient } from './supabase-client';

export const AVATARS_BUCKET = 'avatars';

/** Foto profil. Bucket privat: hanya pemilik folder `{userId}/` yang bisa membaca & menulis. */
export interface AvatarStorage {
  /** Unggah foto baru dan kembalikan path untuk `profiles.avatar_path`. */
  upload(userId: string, photo: Blob): Promise<string>;
  download(path: string): Promise<Blob>;
  remove(path: string): Promise<void>;
}

export class SupabaseAvatarStorage implements AvatarStorage {
  constructor(private readonly client: LbSupabaseClient) {}

  async upload(userId: string, photo: Blob): Promise<string> {
    // Nama baru setiap kali supaya cache foto lama di perangkat lain tidak terpakai.
    const path = `${userId}/${crypto.randomUUID()}.jpg`;
    const { error } = await this.client.storage
      .from(AVATARS_BUCKET)
      .upload(path, photo, { contentType: 'image/jpeg' });
    if (error) throw new Error(error.message);
    return path;
  }

  async download(path: string): Promise<Blob> {
    const { data, error } = await this.client.storage.from(AVATARS_BUCKET).download(path);
    if (error) throw new Error(error.message);
    return data;
  }

  async remove(path: string): Promise<void> {
    const { error } = await this.client.storage.from(AVATARS_BUCKET).remove([path]);
    if (error) throw new Error(error.message);
  }
}

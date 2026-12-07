import { whiteboardsRowSchema } from '@lazy-breaker/core';
import { classifyStorageError } from './book-storage';
import type { LbSupabaseClient } from './supabase-client';

/** Bucket privat isi whiteboard: `{user}/{board}/...` (policy folder pertama = auth.uid()). */
export const WHITEBOARD_FILES_BUCKET = 'whiteboard-files';
export const BLB_MIME = 'application/vnd.lazybreaker.board+json';

/**
 * Path file .blb baru untuk setiap simpan. Nama unik (versi + acak) supaya unggahan yang
 * kalah konflik tidak pernah menimpa file yang sedang ditunjuk server; harus lolos
 * validasi `save_whiteboard_file` (folder papan sendiri, berakhiran .blb).
 */
export const scenePath = (userId: string, boardId: string, version: number, nonce: string) =>
  `${userId}/${boardId}/scene-v${String(version)}-${nonce}.blb`;

export type WhiteboardRemoteErrorCode =
  'offline' | 'conflict' | 'not-found' | 'forbidden' | 'invalid' | 'unknown';

export class WhiteboardRemoteError extends Error {
  constructor(
    readonly code: WhiteboardRemoteErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'WhiteboardRemoteError';
  }
}

/** Metadata isi papan di server (tanpa isi .blb). */
export interface WhiteboardServerMeta {
  version: number;
  scenePath: string | null;
  /** Isi lama di kolom jsonb (sebelum .blb); dipakai bila scenePath kosong. */
  legacyScene: unknown;
}

export interface SaveWhiteboardInput {
  id: string;
  scenePath: string;
  baseVersion: number;
  title?: string | null;
  thumbnailPath?: string | null;
}

/** Akses server untuk isi whiteboard. Isi papan TIDAK lewat sync engine (About #79). */
export interface WhiteboardRemote {
  uploadScene(path: string, body: string): Promise<void>;
  downloadScene(path: string): Promise<string>;
  removeScenes(paths: string[]): Promise<void>;
  /** Gambar & thumbnail. Nama gambar = id isi file, jadi unggah ulang aman (upsert). */
  uploadFile(path: string, body: Blob, contentType: string): Promise<void>;
  downloadFile(path: string): Promise<Blob>;
  /** URL sementara untuk menampilkan thumbnail di daftar. */
  signedUrl(path: string, expiresInSeconds: number): Promise<string>;
  /** RPC `save_whiteboard_file`; mengembalikan versi baru. */
  save(input: SaveWhiteboardInput): Promise<number>;
  /** null bila papan belum ada di server (belum terkirim sync) atau tidak terlihat. */
  fetchMeta(id: string): Promise<WhiteboardServerMeta | null>;
}

interface RpcFailure {
  message: string;
  code?: string;
}

/** Terjemahkan error RPC/PostgREST ke kode yang dipahami penyimpan whiteboard. */
export function classifyRpcError(error: RpcFailure, status: number): WhiteboardRemoteError {
  if (status === 0) return new WhiteboardRemoteError('offline', error.message);
  if (error.message.includes('WHITEBOARD_VERSION_CONFLICT')) {
    return new WhiteboardRemoteError('conflict', error.message);
  }
  if (error.message.includes('WHITEBOARD_NOT_FOUND')) {
    return new WhiteboardRemoteError('not-found', error.message);
  }
  if (/WHITEBOARD_(SCENE|THUMBNAIL)_PATH/.test(error.message)) {
    return new WhiteboardRemoteError('invalid', error.message);
  }
  if (status === 401 || status === 403 || error.code === '42501') {
    return new WhiteboardRemoteError('forbidden', error.message);
  }
  return new WhiteboardRemoteError('unknown', error.message);
}

function fromStorage(error: { message: string; status?: number | string; name?: string }) {
  const classified = classifyStorageError(error);
  const code: WhiteboardRemoteErrorCode =
    classified.code === 'offline' ||
    classified.code === 'not-found' ||
    classified.code === 'forbidden'
      ? classified.code
      : 'unknown';
  return new WhiteboardRemoteError(code, error.message);
}

const versionSchema = whiteboardsRowSchema.shape.version;
const metaSchema = whiteboardsRowSchema.pick({ version: true, scene_path: true, scene: true });

/** fetch() melempar TypeError saat offline; ubah jadi error ber-kode. */
async function offlineGuard<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request();
  } catch (error) {
    throw new WhiteboardRemoteError(
      'offline',
      error instanceof Error ? error.message : String(error),
    );
  }
}

export class SupabaseWhiteboardRemote implements WhiteboardRemote {
  constructor(private readonly client: LbSupabaseClient) {}

  private bucket() {
    return this.client.storage.from(WHITEBOARD_FILES_BUCKET);
  }

  private async storage<T>(
    request: () => Promise<
      { data: T; error: null } | { data: null; error: { message: string; status?: number } }
    >,
  ): Promise<T> {
    let reply;
    try {
      reply = await request();
    } catch (error) {
      // fetch() melempar TypeError saat offline.
      throw new WhiteboardRemoteError(
        'offline',
        error instanceof Error ? error.message : String(error),
      );
    }
    if (reply.error) throw fromStorage(reply.error);
    return reply.data;
  }

  async uploadScene(path: string, body: string): Promise<void> {
    await this.storage(() =>
      this.bucket().upload(path, new Blob([body], { type: BLB_MIME }), {
        contentType: BLB_MIME,
        upsert: false,
      }),
    );
  }

  async downloadScene(path: string): Promise<string> {
    const blob = await this.storage<Blob>(() => this.bucket().download(path));
    return blob.text();
  }

  async removeScenes(paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    await this.storage(() => this.bucket().remove(paths));
  }

  async uploadFile(path: string, body: Blob, contentType: string): Promise<void> {
    await this.storage(() => this.bucket().upload(path, body, { contentType, upsert: true }));
  }

  async downloadFile(path: string): Promise<Blob> {
    return this.storage<Blob>(() => this.bucket().download(path));
  }

  async signedUrl(path: string, expiresInSeconds: number): Promise<string> {
    const data = await this.storage<{ signedUrl: string }>(() =>
      this.bucket().createSignedUrl(path, expiresInSeconds),
    );
    return data.signedUrl;
  }

  async save(input: SaveWhiteboardInput): Promise<number> {
    const reply = await offlineGuard(
      async () =>
        await this.client.rpc('save_whiteboard_file', {
          p_id: input.id,
          p_scene_path: input.scenePath,
          p_base_version: input.baseVersion,
          // Tipe hasil generate tidak mengenal null; di SQL judul null = judul lama dipertahankan.
          p_title: input.title ?? (null as unknown as string),
          ...(input.thumbnailPath ? { p_thumbnail_path: input.thumbnailPath } : {}),
        }),
    );
    if (reply.error) throw classifyRpcError(reply.error, reply.status);
    return versionSchema.parse(reply.data);
  }

  async fetchMeta(id: string): Promise<WhiteboardServerMeta | null> {
    const reply = await offlineGuard(
      async () =>
        await this.client
          .from('whiteboards')
          .select('version, scene_path, scene')
          .eq('id', id)
          .is('deleted_at', null)
          .maybeSingle(),
    );
    if (reply.error) throw classifyRpcError(reply.error, reply.status);
    if (!reply.data) return null;
    const meta = metaSchema.parse(reply.data);
    return { version: meta.version, scenePath: meta.scene_path, legacyScene: meta.scene };
  }
}

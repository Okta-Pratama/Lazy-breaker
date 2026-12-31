import {
  createSupabaseClient,
  LazyBreakerDb,
  SupabaseAdminRemote,
  SupabaseAssistantRemote,
  SupabaseAvatarStorage,
  SupabaseBookCatalog,
  SupabaseBookStorage,
  SupabaseCoachRemote,
  SupabaseGateway,
  SupabaseNotebookFiles,
  SupabaseSpaceRealtime,
  SupabaseSpacesRemote,
  SupabaseWhiteboardRemote,
  type AdminRemote,
  type AssistantRemote,
  type AvatarStorage,
  type BookCatalog,
  type BookStorage,
  type CoachRemote,
  type NotebookFileStorage,
  CARD_FILES_BUCKET,
  SPACE_RECEIPTS_BUCKET,
  type RemoteGateway,
  type SpaceRealtime,
  type SpacesRemote,
  type WhiteboardRemote,
} from '@lazy-breaker/db';
import type { SecureStoragePort } from '@lazy-breaker/platform';
import { z } from 'zod';
import { createSupabaseAuthService, type AuthService } from './auth-service';

/** File buku (Storage) dan katalog bersama: khusus online, tidak lewat sync engine. */
export interface BookServices {
  storage: BookStorage;
  catalog: BookCatalog;
}

/** Semua dependensi data aplikasi; ditukar dengan versi palsu di tes. */
export interface Services {
  auth: AuthService;
  db: LazyBreakerDb;
  gateway: RemoteGateway;
  books: BookServices;
  /** Isi whiteboard (.blb di Storage + RPC simpan); tidak lewat sync engine (About #79). */
  whiteboards: WhiteboardRemote;
  /** Aksi ruang tim yang harus online: undangan, keluar, nama anggota (About #94). */
  spaces: SpacesRemote;
  /** Status langsung & pemicu sync ruang tim (Realtime, 5C). */
  realtime: SpaceRealtime;
  /** Edge Function saran mingguan (tombol "Buat sekarang", 04 §7). */
  coach: CoachRemote;
  /** Asisten: tanya, sisa jatah, dan batas dari admin (blueprint 13). */
  assistant: AssistantRemote;
  /** Kelola Pengguna, hanya untuk admin aplikasi (About #283). */
  admin: AdminRemote;
  /** Foto profil (Storage privat). */
  avatars: AvatarStorage;
  /** Gambar di buku sendiri (Storage privat). */
  notebookFiles: NotebookFileStorage;
  cardFiles: NotebookFileStorage;
  receipts: NotebookFileStorage;
}

const envSchema = z.object({
  VITE_SUPABASE_URL: z.url(),
  VITE_SUPABASE_ANON_KEY: z.string().min(20),
});

export type SupabaseEnv = z.infer<typeof envSchema>;

/** `null` jika `.env.local` belum diisi atau isinya salah. */
export function readSupabaseEnv(env: Record<string, unknown>): SupabaseEnv | null {
  const parsed = envSchema.safeParse(env);
  return parsed.success ? parsed.data : null;
}

export type ConfigError = 'missing' | 'secret_key';

/**
 * Siapkan services dari env tanpa pernah melempar error: kesalahan konfigurasi harus tampil
 * sebagai layar petunjuk, bukan layar putih.
 */
export function bootstrapServices(
  env: Record<string, unknown>,
  storage: SecureStoragePort,
): { ok: true; services: Services } | { ok: false; reason: ConfigError } {
  const parsed = readSupabaseEnv(env);
  if (!parsed) return { ok: false, reason: 'missing' };
  try {
    return { ok: true, services: createServices(parsed, storage) };
  } catch {
    // createSupabaseClient hanya melempar untuk kunci rahasia.
    return { ok: false, reason: 'secret_key' };
  }
}

export function createServices(env: SupabaseEnv, storage: SecureStoragePort): Services {
  const client = createSupabaseClient({
    url: env.VITE_SUPABASE_URL,
    anonKey: env.VITE_SUPABASE_ANON_KEY,
    storage,
  });
  return {
    auth: createSupabaseAuthService(client),
    db: new LazyBreakerDb(),
    gateway: new SupabaseGateway(client),
    books: { storage: new SupabaseBookStorage(client), catalog: new SupabaseBookCatalog(client) },
    whiteboards: new SupabaseWhiteboardRemote(client),
    spaces: new SupabaseSpacesRemote(client),
    realtime: new SupabaseSpaceRealtime(client),
    coach: new SupabaseCoachRemote(client),
    assistant: new SupabaseAssistantRemote(client),
    admin: new SupabaseAdminRemote(client),
    avatars: new SupabaseAvatarStorage(client),
    notebookFiles: new SupabaseNotebookFiles(client),
    cardFiles: new SupabaseNotebookFiles(client, CARD_FILES_BUCKET),
    receipts: new SupabaseNotebookFiles(client, SPACE_RECEIPTS_BUCKET),
  };
}

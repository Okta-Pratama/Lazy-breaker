import { z } from 'zod';
import { COVERS } from './tables';

/**
 * Tabel yang TIDAK ikut sync engine: dibaca/ditulis langsung saat online.
 * - `book_catalog`: katalog bersama tanpa user_id, ditulis hanya admin yang baru memasukkan
 *   password (About #62, #64). Memilih buku dari katalog butuh internet; setelah dipilih, data
 *   filenya disalin ke baris `books` pengguna sehingga buku bisa dibuka offline.
 * - `app_admins`: status admin, diubah lewat fungsi `admin_set_admin` (About #283).
 * - `assistant_quotas`, `admin_actions`: jatah khusus per orang dan riwayat tindakan admin, hanya
 *   lewat fungsi database.
 * - `space_invites`: undangan ruang tim (5B). Dibuat lewat RPC (token di server), dibaca &
 *   dicabut owner/admin saat online. Tidak perlu offline: mengundang memang butuh internet.
 * - `assistant_limits`, `assistant_usage`: jatah Asisten (About #279), dibaca lewat fungsi database.
 */

const timestamp = z.iso.datetime({ offset: true });

export const bookCatalogRowSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(300),
  author: z.string().max(200).nullable(),
  language: z.string().min(1),
  format: z.enum(['epub', 'pdf']),
  /** `catalog/<id>.<format>` di bucket `book-files`. */
  file_path: z.string().startsWith('catalog/'),
  /** `catalog/<id>.jpg` di bucket `book-covers`. */
  cover_path: z.string().startsWith('catalog/').nullable(),
  file_size_bytes: z.number().int().positive(),
  total_pages: z.number().int().positive().nullable(),
  created_by: z.uuid().nullable(),
  created_at: timestamp,
  updated_at: timestamp,
  deleted_at: timestamp.nullable(),
});

export const appAdminsRowSchema = z.object({
  user_id: z.uuid(),
  created_at: timestamp,
});

const invitableRoleSchema = z.enum(['admin', 'editor', 'viewer']);

export const spaceInvitesRowSchema = z.object({
  id: z.uuid(),
  space_id: z.uuid(),
  user_id: z.uuid(),
  email: z.string().nullable(),
  role: invitableRoleSchema,
  token_hash: z.string(),
  expires_at: timestamp,
  max_uses: z.number().int().positive().nullable(),
  used_count: z.number().int().min(0),
  revoked_at: timestamp.nullable(),
  created_at: timestamp,
  updated_at: timestamp,
  deleted_at: timestamp.nullable(),
});
export type SpaceInviteRow = z.infer<typeof spaceInvitesRowSchema>;

/** Hasil RPC `create_space_invite`: token mentah hanya ada di sini (sekali). */
export const createdInviteSchema = z.object({
  id: z.uuid(),
  token: z.string().regex(/^[0-9a-f]{48}$/),
  expires_at: timestamp,
});
export type CreatedInvite = z.infer<typeof createdInviteSchema>;

export const inviteStatusSchema = z.enum([
  'valid',
  'expired',
  'revoked',
  'used_up',
  'wrong_email',
  'member',
]);
export type InviteStatus = z.infer<typeof inviteStatusSchema>;

/** Hasil RPC `preview_space_invite` (ringkasan sebelum layar persetujuan). */
export const invitePreviewSchema = z.object({
  invite_id: z.uuid(),
  space_id: z.uuid(),
  space_name: z.string(),
  space_color: z.string().nullable(),
  role: invitableRoleSchema,
  inviter_name: z.string(),
  status: inviteStatusSchema,
  expires_at: timestamp,
});
export type InvitePreview = z.infer<typeof invitePreviewSchema>;

/** Hasil RPC `my_space_invites` (undangan email untuk akun ini). */
export const myInviteSchema = invitePreviewSchema.omit({ status: true });
export type MyInvite = z.infer<typeof myInviteSchema>;

export const assistantLimitsRowSchema = z.object({
  id: z.boolean(),
  enabled: z.boolean(),
  photos_per_day: z.number().int(),
  messages_per_day: z.number().int(),
  monthly_budget_micros: z.number().int(),
  money_access: z.enum(['off', 'admin', 'all']),
  plans_access: z.enum(['off', 'admin', 'all']),
  updated_by: z.uuid().nullable(),
  created_at: timestamp,
  updated_at: timestamp,
});

export const assistantUsageRowSchema = z.object({
  user_id: z.uuid(),
  usage_date: z.iso.date(),
  photos: z.number().int(),
  messages: z.number().int(),
  cost_micros: z.number().int(),
  created_at: timestamp,
  updated_at: timestamp,
});

export const assistantQuotasRowSchema = z.object({
  user_id: z.uuid(),
  photos_per_day: z.number().int(),
  messages_per_day: z.number().int(),
  created_at: timestamp,
  updated_at: timestamp,
});

export const adminActionsRowSchema = z.object({
  id: z.uuid(),
  actor_id: z.uuid().nullable(),
  target_id: z.uuid().nullable(),
  action: z.string(),
  detail: z.unknown(),
  created_at: timestamp,
});

export const onlineRowSchemas = {
  book_catalog: bookCatalogRowSchema,
  app_admins: appAdminsRowSchema,
  space_invites: spaceInvitesRowSchema,
  assistant_limits: assistantLimitsRowSchema,
  assistant_usage: assistantUsageRowSchema,
  assistant_quotas: assistantQuotasRowSchema,
  admin_actions: adminActionsRowSchema,
} as const;

export type OnlineTableName = keyof typeof onlineRowSchemas;
export type OnlineRowOf<T extends OnlineTableName> = z.infer<(typeof onlineRowSchemas)[T]>;
export type BookCatalogRow = OnlineRowOf<'book_catalog'>;

/**
 * Baris baru dari unggahan admin. `id` dibuat klien supaya path file bisa ditulis sebelum
 * barisnya ada (file diunggah lebih dulu: tidak ada entri katalog tanpa file).
 */
export const bookCatalogCreateSchema = bookCatalogRowSchema.pick({
  id: true,
  title: true,
  author: true,
  language: true,
  format: true,
  file_path: true,
  cover_path: true,
  file_size_bytes: true,
  total_pages: true,
});
export type BookCatalogCreate = z.infer<typeof bookCatalogCreateSchema>;

/** Yang boleh diubah admin setelah unggah: judul & penulis. */
export const bookCatalogUpdateSchema = bookCatalogRowSchema.pick({ title: true, author: true });
export type BookCatalogUpdate = z.infer<typeof bookCatalogUpdateSchema>;

// Bentuk balasan RPC/PostgREST ruang tim (selalu array baris), divalidasi sebelum dipakai.
export const createdInviteListSchema = z.array(createdInviteSchema);
export const invitePreviewListSchema = z.array(invitePreviewSchema);
export const myInviteListSchema = z.array(myInviteSchema);
export const spaceInviteListSchema = z.array(spaceInvitesRowSchema);
export const memberProfileListSchema = z.array(
  z.object({ user_id: z.uuid(), display_name: z.string(), avatar_path: z.string().nullable() }),
);
/** Profil satu anggota; angkanya null bila pemiliknya tidak membagikannya. */
export const spaceMemberProfileSchema = z.array(
  z.object({
    user_id: z.uuid(),
    display_name: z.string(),
    avatar_path: z.string().nullable(),
    headline: z.string().nullable(),
    bio: z.string().nullable(),
    cover: z.enum(COVERS).catch('charcoal'),
    focus_seconds: z.number().int().nullable(),
    tasks_done: z.number().int().nullable(),
    books_written: z.number().int().nullable(),
  }),
);
/** Id ruang yang dikembalikan RPC terima undangan. */
export const spaceIdResultSchema = z.uuid();

/**
 * Status langsung anggota di kanal Realtime `space:{id}` (11-fitur-tim §5.2). Dikirim klien lain,
 * jadi divalidasi sebelum ditampilkan. Tidak disimpan di database.
 */
export const presencePayloadSchema = z.object({
  user_id: z.uuid(),
  status: z.enum(['working', 'idle', 'online']),
  card_id: z.uuid().nullable(),
  started_at: timestamp.nullable(),
  platform: z.string().max(20),
});

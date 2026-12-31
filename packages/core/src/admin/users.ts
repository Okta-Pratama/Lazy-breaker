import { z } from 'zod';

/**
 * Kelola Pengguna (About #283): balasan fungsi database `admin_users` dan `admin_user`. Hanya data
 * akun dan jumlah pemakaian Asisten; isi milik pengguna memang tidak dikirim server.
 */

const count = z.number().int().nonnegative();
const timestamp = z.iso.datetime({ offset: true });

const accountShape = {
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  createdAt: timestamp,
  /** `null` = belum pernah masuk. */
  lastSignInAt: timestamp.nullable(),
  disabled: z.boolean(),
  admin: z.boolean(),
  photosToday: count,
  messagesToday: count,
};

export const managedUserSchema = z.object(accountShape);
export type ManagedUser = z.infer<typeof managedUserSchema>;

export const managedUserListSchema = z.object({
  /** Semua akun, tanpa saringan. */
  total: count,
  /** Mendaftar dalam tujuh hari terakhir. */
  recent: count,
  /** Yang cocok dengan pencarian; bisa lebih banyak dari `users`. */
  matching: count,
  users: z.array(managedUserSchema),
});
export type ManagedUserList = z.infer<typeof managedUserListSchema>;

export type UserFilter = 'all' | 'disabled' | 'admin';

export const userQuotaSchema = z.object({ photosPerDay: count, messagesPerDay: count });
export type UserQuota = z.infer<typeof userQuotaSchema>;

const quotaDetailSchema = z.object({
  photosFrom: count,
  photosTo: count,
  messagesFrom: count,
  messagesTo: count,
});

const entry = { id: z.uuid(), at: timestamp, by: z.string().nullable() };
export const adminActionSchema = z.discriminatedUnion('action', [
  z.object({ ...entry, action: z.literal('quota_set'), detail: quotaDetailSchema }),
  z.object({
    ...entry,
    action: z.enum(['quota_cleared', 'admin_granted', 'admin_revoked', 'disabled', 'enabled']),
  }),
]);
export type AdminAction = z.infer<typeof adminActionSchema>;

export const managedUserDetailSchema = z.object({
  ...accountShape,
  /** Tidak bisa dicabut, supaya aplikasi selalu punya pengurus. */
  onlyAdmin: z.boolean(),
  photosMonth: count,
  messagesMonth: count,
  /** `null` = ikut jatah untuk semua orang. */
  quota: userQuotaSchema.nullable(),
  shared: userQuotaSchema,
  history: z.array(adminActionSchema),
});
export type ManagedUserDetail = z.infer<typeof managedUserDetailSchema>;

export interface QuotaChange {
  part: 'photos' | 'messages';
  from: number;
  to: number;
}

/** Bagian jatah yang benar-benar berubah; kosong bila angkanya sama dengan jatah umum. */
export function quotaChanges(detail: z.infer<typeof quotaDetailSchema>): QuotaChange[] {
  const parts: QuotaChange[] = [
    { part: 'photos', from: detail.photosFrom, to: detail.photosTo },
    { part: 'messages', from: detail.messagesFrom, to: detail.messagesTo },
  ];
  return parts.filter((change) => change.from !== change.to);
}

export const sameQuota = (a: UserQuota | null, b: UserQuota | null): boolean =>
  a === null || b === null
    ? a === b
    : a.photosPerDay === b.photosPerDay && a.messagesPerDay === b.messagesPerDay;

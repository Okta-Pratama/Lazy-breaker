import { z } from 'zod';

/**
 * Tabel yang TIDAK ikut sync engine: dibaca/ditulis langsung saat online.
 * - `book_catalog`: katalog bersama tanpa user_id, ditulis hanya admin. Menambah buku dari
 *   katalog memang butuh internet (file ada di URL luar), jadi tidak perlu cache offline.
 * - `app_admins`: status admin, hanya bisa diisi lewat SQL.
 */

const timestamp = z.iso.datetime({ offset: true });

export const bookCatalogRowSchema = z.object({
  id: z.uuid(),
  title: z.string().trim().min(1).max(300),
  author: z.string().max(200).nullable(),
  language: z.string().min(1),
  format: z.enum(['epub', 'pdf']),
  external_url: z.url({ protocol: /^https?$/ }),
  cover_url: z.url({ protocol: /^https?$/ }).nullable(),
  created_by: z.uuid().nullable(),
  created_at: timestamp,
  updated_at: timestamp,
  deleted_at: timestamp.nullable(),
});

export const appAdminsRowSchema = z.object({
  user_id: z.uuid(),
  created_at: timestamp,
});

export const onlineRowSchemas = {
  book_catalog: bookCatalogRowSchema,
  app_admins: appAdminsRowSchema,
} as const;

export type OnlineTableName = keyof typeof onlineRowSchemas;
export type OnlineRowOf<T extends OnlineTableName> = z.infer<(typeof onlineRowSchemas)[T]>;
export type BookCatalogRow = OnlineRowOf<'book_catalog'>;

/** Isian formulir admin katalog (07, audit §8.7 "Admin katalog"). */
export const bookCatalogInputSchema = bookCatalogRowSchema.pick({
  title: true,
  author: true,
  format: true,
  external_url: true,
  cover_url: true,
});
export type BookCatalogInput = z.infer<typeof bookCatalogInputSchema>;

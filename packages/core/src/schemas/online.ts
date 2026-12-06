import { z } from 'zod';

/**
 * Tabel yang TIDAK ikut sync engine: dibaca/ditulis langsung saat online.
 * - `book_catalog`: katalog bersama tanpa user_id, ditulis hanya admin yang baru memasukkan
 *   password (About #62, #64). Memilih buku dari katalog butuh internet; setelah dipilih, data
 *   filenya disalin ke baris `books` pengguna sehingga buku bisa dibuka offline.
 * - `app_admins`: status admin, hanya bisa diisi lewat SQL.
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

export const onlineRowSchemas = {
  book_catalog: bookCatalogRowSchema,
  app_admins: appAdminsRowSchema,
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

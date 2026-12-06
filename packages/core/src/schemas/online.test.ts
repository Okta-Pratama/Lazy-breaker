import { describe, expect, it } from 'vitest';
import { bookCatalogCreateSchema, bookCatalogRowSchema, bookCatalogUpdateSchema } from './online';

const ID = '0193a3b0-0000-7000-8000-000000000001';
const row = {
  id: ID,
  title: 'Filsafat Teras',
  author: 'Henry Manampiring',
  language: 'id',
  format: 'pdf',
  file_path: `catalog/${ID}.pdf`,
  cover_path: `catalog/${ID}.jpg`,
  file_size_bytes: 2048,
  total_pages: 320,
  created_by: null,
  created_at: '2026-12-06T08:00:00+00:00',
  updated_at: '2026-12-06T08:00:00+00:00',
  deleted_at: null,
};

describe('bookCatalogRowSchema', () => {
  it('menerima baris katalog yang valid', () => {
    expect(bookCatalogRowSchema.safeParse(row).success).toBe(true);
  });

  it.each([
    ['file_path', 'https://contoh.test/buku.pdf'],
    ['file_path', `11111111-1111-1111-1111-111111111111/${ID}.pdf`],
    ['cover_path', 'javascript:alert(1)'],
    ['file_size_bytes', 0],
    ['title', '   '],
    ['format', 'docx'],
  ])('%s menolak %j', (column, value) => {
    expect(bookCatalogRowSchema.safeParse({ ...row, [column]: value }).success).toBe(false);
  });
});

describe('bookCatalogCreateSchema & bookCatalogUpdateSchema', () => {
  it('memangkas spasi judul', () => {
    const parsed = bookCatalogCreateSchema.parse({ ...row, title: '  Judul  ' });
    expect(parsed.title).toBe('Judul');
    expect(bookCatalogUpdateSchema.parse({ title: ' Baru ', author: null })).toEqual({
      title: 'Baru',
      author: null,
    });
  });

  it('ubah hanya menyentuh judul & penulis', () => {
    expect(Object.keys(bookCatalogUpdateSchema.parse(row)).sort()).toEqual(['author', 'title']);
  });
});

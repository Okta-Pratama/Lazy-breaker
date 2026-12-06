import { describe, expect, it } from 'vitest';
import { bookCatalogInputSchema, bookCatalogRowSchema } from './online';

const row = {
  id: '0193a3b0-0000-7000-8000-000000000001',
  title: 'Filsafat Teras',
  author: 'Henry Manampiring',
  language: 'id',
  format: 'pdf',
  external_url: 'https://contoh.test/buku.pdf',
  cover_url: null,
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
    ['external_url', 'javascript:alert(1)'],
    ['external_url', 'ftp://contoh.test/a.pdf'],
    ['title', '   '],
    ['format', 'docx'],
  ])('%s menolak %j', (column, value) => {
    expect(bookCatalogRowSchema.safeParse({ ...row, [column]: value }).success).toBe(false);
  });
});

describe('bookCatalogInputSchema', () => {
  it('memangkas spasi judul', () => {
    const parsed = bookCatalogInputSchema.parse({
      title: '  Judul  ',
      author: null,
      format: 'epub',
      external_url: 'https://contoh.test/a.epub',
      cover_url: null,
    });
    expect(parsed.title).toBe('Judul');
  });
});

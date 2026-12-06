import { describe, expect, it } from 'vitest';
import { catalogCoverPath, catalogFilePath, classifyStorageError } from './book-storage';

describe('path file katalog', () => {
  it('folder pertama = catalog (syarat policy Storage & constraint book_catalog)', () => {
    expect(catalogFilePath('c1', 'epub')).toBe('catalog/c1.epub');
    expect(catalogCoverPath('c1')).toBe('catalog/c1.jpg');
  });
});

describe('classifyStorageError', () => {
  it('413 / ukuran maksimum = terlalu besar', () => {
    expect(classifyStorageError({ message: 'Payload too large', status: 413 }).code).toBe(
      'too-large',
    );
    expect(
      classifyStorageError({
        message: 'The object exceeded the maximum allowed size',
        statusCode: '413',
      }).code,
    ).toBe('too-large');
  });

  it('RLS / 403 = dilarang', () => {
    expect(
      classifyStorageError({ message: 'new row violates row-level security policy', status: 400 })
        .code,
    ).toBe('forbidden');
  });

  it('tipe file ditolak bucket', () => {
    expect(
      classifyStorageError({ message: 'mime type text/plain is not supported', status: 400 }).code,
    ).toBe('unsupported-type');
  });

  it('tidak ditemukan', () => {
    expect(classifyStorageError({ message: 'Object not found', status: 404 }).code).toBe(
      'not-found',
    );
  });

  it('gagal fetch tanpa status = offline', () => {
    expect(
      classifyStorageError({ message: 'TypeError: Failed to fetch', name: 'StorageUnknownError' })
        .code,
    ).toBe('offline');
  });

  it('lainnya = unknown', () => {
    expect(classifyStorageError({ message: 'Internal', status: 500 }).code).toBe('unknown');
  });
});

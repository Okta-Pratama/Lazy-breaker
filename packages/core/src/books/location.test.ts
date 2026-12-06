import { describe, expect, it } from 'vitest';
import { formatLocation, parseLocation, type BookLocation } from './location';

describe('parseLocation', () => {
  it('membaca halaman PDF', () => {
    expect(parseLocation('page:12')).toEqual({ kind: 'page', page: 12 });
  });

  it('membaca CFI EPUB apa adanya', () => {
    expect(parseLocation('epubcfi(/6/4!/4/2/1:0)')).toEqual({
      kind: 'cfi',
      cfi: 'epubcfi(/6/4!/4/2/1:0)',
    });
  });

  it('membaca catatan umum seluruh buku', () => {
    expect(parseLocation('book')).toEqual({ kind: 'book' });
  });

  it('membaca highlight PDF berbentuk JSON {page, rects}', () => {
    const raw = JSON.stringify({ page: 3, rects: [{ x: 1, y: 2, width: 30, height: 10 }] });
    expect(parseLocation(raw)).toEqual({
      kind: 'pdf-highlight',
      page: 3,
      rects: [{ x: 1, y: 2, width: 30, height: 10 }],
    });
  });

  it.each(['', 'page:', 'page:0', 'page:-2', 'page:1.5', 'page:abc', 'epubcfi(', 'chapter:2'])(
    'menolak lokasi tidak valid %j',
    (raw) => {
      expect(parseLocation(raw)).toBeNull();
    },
  );

  it('menolak JSON highlight yang rusak atau tanpa rects', () => {
    expect(parseLocation('{"page":2}')).toBeNull();
    expect(parseLocation('{"page":0,"rects":[]}')).toBeNull();
    expect(parseLocation('{"page":2,"rects":[{"x":"a"}]}')).toBeNull();
    expect(parseLocation('{rusak')).toBeNull();
  });

  it('menerima null sebagai "belum ada lokasi"', () => {
    expect(parseLocation(null)).toBeNull();
  });
});

describe('formatLocation', () => {
  const cases: [BookLocation, string][] = [
    [{ kind: 'page', page: 7 }, 'page:7'],
    [{ kind: 'cfi', cfi: 'epubcfi(/6/2!/4/1:0)' }, 'epubcfi(/6/2!/4/1:0)'],
    [{ kind: 'book' }, 'book'],
  ];

  it.each(cases)('menulis %j sebagai %s', (location, raw) => {
    expect(formatLocation(location)).toBe(raw);
  });

  it('bolak-balik dengan parseLocation untuk highlight PDF', () => {
    const location: BookLocation = {
      kind: 'pdf-highlight',
      page: 4,
      rects: [{ x: 10.5, y: 20, width: 100, height: 12.25 }],
    };
    expect(parseLocation(formatLocation(location))).toEqual(location);
  });

  it('menolak nomor halaman tidak valid', () => {
    expect(() => formatLocation({ kind: 'page', page: 0 })).toThrow(RangeError);
  });
});

import { describe, expect, it } from 'vitest';
import { decodePageNote, encodePageNote } from './page-note';

const box = { id: 'a', v: { hp: 2 }, kind: 'text', x: 60, y: 90, text: 'Kalimat kedua.' };

describe('catatan darurat halaman buku', () => {
  it('kembali utuh, termasuk isian kotak yang tidak dikenal versi ini', () => {
    const note = { boxes: { a: box }, patch: { title: 'Bab 1', chapter: null, position: 2 } };
    expect(decodePageNote(encodePageNote(note))).toEqual(note);
  });

  it('tanpa perubahan judul, bab, atau urutan: hanya isi halamannya', () => {
    const note = { boxes: { a: box }, patch: {} };
    expect(decodePageNote(encodePageNote(note))).toEqual(note);
  });

  it('yang rusak atau terpotong dilewati supaya bukunya tetap bisa dibuka', () => {
    expect(decodePageNote('{"boxes":{"a"')).toBeNull();
    expect(decodePageNote('{"boxes":{"a":{"id":"a"}},"patch":{}}')).toBeNull();
  });
});

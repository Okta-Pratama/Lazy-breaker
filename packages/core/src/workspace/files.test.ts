import { describe, expect, it } from 'vitest';
import type { Scene, SceneElement } from './blb';
import {
  dataUrlBytes,
  exportFileName,
  fillFileData,
  filesMissingData,
  filesToUpload,
  IMAGE_UPLOAD_MAX_BYTES,
  storageFileName,
  withoutFileData,
} from './files';

const image = (id: string, fileId: string): SceneElement => ({
  id,
  type: 'image',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  fileId,
});

const PNG_1X1 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const scene = (files: Scene['files'], elements: SceneElement[]): Scene => ({
  elements,
  appState: {},
  files,
});

describe('dataUrlBytes', () => {
  it('menghitung ukuran isi base64 tanpa padding', () => {
    expect(dataUrlBytes('data:text/plain;base64,aGVsbG8=')).toBe(5);
    expect(dataUrlBytes('data:text/plain;base64,aGk=')).toBe(2);
    expect(dataUrlBytes(PNG_1X1)).toBe(70);
  });

  it('bukan base64 → panjang teks', () => {
    expect(dataUrlBytes('data:image/svg+xml,<svg/>')).toBe(6);
    expect(dataUrlBytes('bukan data url')).toBe(0);
  });
});

describe('filesToUpload', () => {
  it('hanya file dipakai elemen, punya dataURL, belum terunggah, dan tidak terlalu besar', () => {
    const big = `data:image/png;base64,${'A'.repeat(Math.ceil((IMAGE_UPLOAD_MAX_BYTES + 3) / 3) * 4)}`;
    const s = scene(
      {
        a: { id: 'a', mimeType: 'image/png', dataURL: PNG_1X1, created: 1 },
        b: { id: 'b', mimeType: 'image/png', dataURL: PNG_1X1, created: 1 },
        c: { id: 'c', mimeType: 'image/png', created: 1 },
        d: { id: 'd', mimeType: 'image/png', dataURL: PNG_1X1, created: 1 },
        e: { id: 'e', mimeType: 'image/png', dataURL: big, created: 1 },
      },
      [image('1', 'a'), image('2', 'b'), image('3', 'c'), image('5', 'e')],
    );
    const result = filesToUpload(s, new Set(['b']));
    expect(result.upload.map((f) => f.id)).toEqual(['a']);
    expect(result.tooLarge.map((f) => f.id)).toEqual(['e']);
  });

  it('elemen gambar yang terhapus tidak diunggah', () => {
    const s = scene({ a: { id: 'a', mimeType: 'image/png', dataURL: PNG_1X1, created: 1 } }, [
      { ...image('1', 'a'), isDeleted: true },
    ]);
    expect(filesToUpload(s, new Set()).upload).toEqual([]);
  });
});

describe('filesMissingData', () => {
  it('id file yang dipakai elemen tetapi belum punya dataURL', () => {
    const s = scene(
      {
        a: { id: 'a', mimeType: 'image/png', created: 1 },
        b: { id: 'b', mimeType: 'image/png', dataURL: PNG_1X1, created: 1 },
      },
      [image('1', 'a'), image('2', 'b'), image('3', 'x')],
    );
    expect(filesMissingData(s)).toEqual(['a', 'x']);
  });
});

describe('storageFileName', () => {
  it('nama aman untuk Storage dengan ekstensi dari jenis file', () => {
    expect(storageFileName('3f9a0b', 'image/png')).toBe('img-3f9a0b.png');
    expect(storageFileName('ab/../c d', 'image/jpeg')).toBe('img-ab_.._c_d.jpg');
    expect(storageFileName('x', 'image/svg+xml')).toBe('img-x.svg');
    expect(storageFileName('x', 'application/octet-stream')).toBe('img-x.bin');
    expect(storageFileName('y'.repeat(200), 'image/webp')).toBe(`img-${'y'.repeat(100)}.webp`);
  });
});

describe('exportFileName', () => {
  it('judul jadi nama file yang aman di semua sistem', () => {
    expect(exportFileName('Rencana Mingguan', 'png', 'Tanpa judul')).toBe('Rencana Mingguan.png');
    expect(exportFileName('a/b:c*?"<>|', 'blb', 'Tanpa judul')).toBe('a-b-c-.blb');
    expect(exportFileName('   ', 'svg', 'Tanpa judul')).toBe('Tanpa judul.svg');
    expect(exportFileName('...', 'svg', 'Papan')).toBe('Papan.svg');
    expect(exportFileName('x'.repeat(200), 'png', 'P')).toBe(`${'x'.repeat(80)}.png`);
  });
});

describe('isi gambar di catatan darurat', () => {
  const file = (id: string, dataURL?: string) => ({
    id,
    mimeType: 'image/png',
    created: 1,
    ...(dataURL ? { dataURL } : {}),
  });

  it('isi yang sudah tersimpan di tempat lain dan gambar efek tidak ikut disalin', () => {
    const s = scene(
      { lama: file('lama', PNG_1X1), baru: file('baru', PNG_1X1), 'fx-a': file('fx-a', PNG_1X1) },
      [image('1', 'lama'), image('2', 'baru'), image('fx-a', 'fx-a')],
    );
    const light = withoutFileData(s, new Set(['lama']));
    expect(light.files.lama).toEqual(file('lama'));
    expect(light.files.baru).toEqual(file('baru', PNG_1X1));
    expect(light.files['fx-a']).toEqual(file('fx-a'));
    // Papan aslinya masih dipakai kanvas.
    expect(s.files.lama?.dataURL).toBe(PNG_1X1);
  });

  it('isi yang kosong diambil lagi dari salinan yang ada; yang sudah berisi tetap', () => {
    const s = scene({ a: file('a'), b: file('b', PNG_1X1), c: file('c') }, [
      image('1', 'a'),
      image('2', 'b'),
      image('3', 'c'),
    ]);
    const filled = fillFileData(
      s,
      undefined,
      scene({ a: file('a', 'data:draf'), b: file('b', 'data:lain') }, []),
      scene({ a: file('a', 'data:cache') }, []),
    );
    expect(filled.files.a?.dataURL).toBe('data:draf');
    expect(filled.files.b?.dataURL).toBe(PNG_1X1);
    expect(filled.files.c).toEqual(file('c'));
  });
});

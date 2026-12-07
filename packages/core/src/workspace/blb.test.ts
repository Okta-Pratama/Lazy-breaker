import { describe, expect, it } from 'vitest';
import { BlbFormatError, cleanScene, decodeBlb, emptyScene, encodeBlb, type Scene } from './blb';

const rect = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 11,
  isDeleted: false,
  x: 0,
  y: 0,
  ...extra,
});

const image = (id: string, fileId: string, extra: Record<string, unknown> = {}) => ({
  ...rect(id),
  type: 'image',
  fileId,
  ...extra,
});

const file = (id: string) => ({
  id,
  mimeType: 'image/png',
  dataURL: 'data:image/png;base64,AAAA',
  created: 1,
});

describe('cleanScene', () => {
  it('membuang elemen terhapus dan appState di luar daftar yang diizinkan', () => {
    const cleaned = cleanScene({
      elements: [rect('a'), rect('b', { isDeleted: true })],
      appState: {
        viewBackgroundColor: '#fff',
        gridSize: 20,
        gridStep: 5,
        gridModeEnabled: true,
        zoom: { value: 2 },
        selectedElementIds: { a: true },
        theme: 'dark',
      },
      files: {},
    });
    expect(cleaned.elements.map((e) => e.id)).toEqual(['a']);
    expect(cleaned.appState).toEqual({
      viewBackgroundColor: '#fff',
      gridSize: 20,
      gridStep: 5,
      gridModeEnabled: true,
    });
  });

  it('hanya menyimpan file yang dipakai gambar yang masih ada', () => {
    const cleaned = cleanScene({
      elements: [image('i1', 'f1'), image('i2', 'f2', { isDeleted: true })],
      appState: {},
      files: { f1: file('f1'), f2: file('f2'), f3: file('f3') },
    });
    expect(Object.keys(cleaned.files)).toEqual(['f1']);
    expect(cleaned.files.f1?.dataURL).toBe('data:image/png;base64,AAAA');
  });

  it('mode server melepas dataURL (gambar disimpan terpisah di Storage)', () => {
    const cleaned = cleanScene(
      { elements: [image('i1', 'f1')], appState: {}, files: { f1: file('f1') } },
      { stripDataUrls: true },
    );
    expect(cleaned.files.f1).toEqual({ id: 'f1', mimeType: 'image/png', created: 1 });
  });

  it('menerima masukan setengah jadi (tanpa appState/files)', () => {
    expect(cleanScene({ elements: [rect('a')] })).toEqual({
      elements: [rect('a')],
      appState: {},
      files: {},
    });
  });
});

describe('encodeBlb / decodeBlb', () => {
  const scene: Scene = {
    elements: [rect('a'), rect('gone', { isDeleted: true })],
    appState: { viewBackgroundColor: '#fafafa', zoom: 3 },
    files: {},
  };

  it('kompatibel .excalidraw: type, version, source, plus metadata Lazy Breaker', () => {
    const json = JSON.parse(encodeBlb(scene, { title: 'Kuliah', template: 'cornell' })) as Record<
      string,
      unknown
    >;
    expect(json).toMatchObject({
      type: 'excalidraw',
      version: 2,
      source: 'lazy-breaker',
      elements: [rect('a')],
      appState: { viewBackgroundColor: '#fafafa' },
      files: {},
      lazyBreaker: { format: 'blb', formatVersion: 1, title: 'Kuliah', template: 'cornell' },
    });
  });

  it('bolak-balik menghasilkan scene bersih + metadata', () => {
    const decoded = decodeBlb(encodeBlb(scene, { title: 'Kuliah', template: null }));
    expect(decoded.scene).toEqual(cleanScene(scene));
    expect(decoded.meta).toEqual({ title: 'Kuliah', template: null });
  });

  it('file .excalidraw biasa bisa dibuka (tanpa metadata)', () => {
    const excalidraw = JSON.stringify({
      type: 'excalidraw',
      version: 2,
      source: 'https://excalidraw.com',
      elements: [rect('x')],
      appState: { viewBackgroundColor: '#000', gridSize: null },
      files: { f1: file('f1') },
    });
    const decoded = decodeBlb(excalidraw);
    expect(decoded.meta).toBeNull();
    expect(decoded.scene.elements).toEqual([rect('x')]);
    // File tanpa gambar yang memakainya dibuang.
    expect(decoded.scene.files).toEqual({});
    expect(decoded.scene.appState).toEqual({ viewBackgroundColor: '#000', gridSize: null });
  });

  it('opsi stripDataUrls dipakai untuk salinan di server', () => {
    const body = encodeBlb(
      { elements: [image('i', 'f1')], appState: {}, files: { f1: file('f1') } },
      { title: 'A', template: null },
      { stripDataUrls: true },
    );
    expect(decodeBlb(body).scene.files.f1).toEqual({ id: 'f1', mimeType: 'image/png', created: 1 });
  });

  it.each([
    ['bukan JSON', '{oops', 'not-json'],
    ['bukan excalidraw', JSON.stringify({ type: 'lain', elements: [] }), 'invalid'],
    [
      'elemen rusak',
      JSON.stringify({ type: 'excalidraw', version: 2, elements: [{ id: 1 }] }),
      'invalid',
    ],
    [
      'format .blb lebih baru',
      JSON.stringify({
        type: 'excalidraw',
        version: 2,
        elements: [],
        lazyBreaker: { format: 'blb', formatVersion: 99, title: 'x', template: null },
      }),
      'newer-version',
    ],
  ])('menolak %s', (_label, body, code) => {
    try {
      decodeBlb(body);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(BlbFormatError);
      expect((error as BlbFormatError).code).toBe(code);
    }
  });

  it('emptyScene', () => {
    expect(emptyScene()).toEqual({ elements: [], appState: {}, files: {} });
  });
});

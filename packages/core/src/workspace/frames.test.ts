import { describe, expect, it } from 'vitest';
import type { Scene, SceneElement } from './blb';
import { frameScene, inspectFrame, listFrames, WHOLE_BOARD } from './frames';

const el = (id: string, extra: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 7,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 100,
  height: 50,
  ...extra,
});
const frame = (id: string, extra: Record<string, unknown> = {}) =>
  el(id, { type: 'frame', width: 390.4, height: 844, name: 'Halaman Masuk', ...extra });
const scene = (elements: SceneElement[], bg = '#ffffff'): Scene => ({
  elements,
  appState: { viewBackgroundColor: bg },
  files: {},
});

describe('listFrames', () => {
  it('bingkai yang masih ada, urut kiri ke kanan lalu atas ke bawah', () => {
    const s = scene([
      frame('kanan', { x: 500 }),
      frame('hapus', { isDeleted: true }),
      el('kotak'),
      frame('bawah', { x: 0, y: 900, name: null }),
      frame('kiri', { x: 0 }),
    ]);
    expect(listFrames(s).map((f) => f.elementId)).toEqual(['kiri', 'bawah', 'kanan']);
    expect(listFrames(s)[0]).toMatchObject({ name: 'Halaman Masuk', width: 390, height: 844 });
    expect(listFrames(s)[1]?.name).toBe('');
  });
});

describe('inspectFrame', () => {
  const base = scene([frame('f'), el('isi', { frameId: 'f' }), el('luar')]);
  const hash = (s: Scene, id = 'f') => inspectFrame(s, id)?.hash;

  it('null bila bingkainya tidak ada, terhapus, atau bukan bingkai', () => {
    expect(inspectFrame(base, 'x')).toBeNull();
    expect(inspectFrame(base, 'isi')).toBeNull();
    expect(inspectFrame(scene([frame('f', { isDeleted: true })]), 'f')).toBeNull();
  });

  it('tanda isi berubah bila isi, urutan, atau latarnya berubah', () => {
    const changed = scene([frame('f'), el('isi', { frameId: 'f', version: 2 }), el('luar')]);
    const removed = scene([frame('f'), el('isi', { frameId: 'f', isDeleted: true })]);
    expect(hash(changed)).not.toBe(hash(base));
    expect(hash(removed)).not.toBe(hash(base));
    expect(hash(scene(base.elements, '#000000'))).not.toBe(hash(base));
    const two = [el('a', { frameId: 'f' }), el('b', { frameId: 'f' })];
    expect(hash(scene([frame('f'), ...two]))).not.toBe(hash(scene([frame('f'), ...two.reverse()])));
  });

  it('tanda isi tetap bila yang berubah di luar bingkai', () => {
    const outside = scene([frame('f'), el('isi', { frameId: 'f' }), el('luar', { version: 9 })]);
    expect(hash(outside)).toBe(hash(base));
  });

  it('seluruh papan: semua elemen, ukuran dari batas isinya; papan kosong null', () => {
    const s = scene([el('a', { x: -20, y: 10 }), el('b', { x: 200, y: 100 })]);
    expect(inspectFrame(s, WHOLE_BOARD)).toMatchObject({ name: '', width: 320, height: 140 });
    expect(hash(scene([frame('f'), el('luar', { version: 9 })]), WHOLE_BOARD)).not.toBe(
      hash(scene([frame('f'), el('luar')]), WHOLE_BOARD),
    );
    expect(inspectFrame(scene([]), WHOLE_BOARD)).toBeNull();
  });
});

describe('frameScene', () => {
  it('hanya bingkai dan isinya, tanpa elemen terhapus atau di luar', () => {
    const s = scene([
      frame('f'),
      el('isi', { frameId: 'f' }),
      el('hapus', { frameId: 'f', isDeleted: true }),
      el('luar'),
    ]);
    expect(frameScene(s, 'f').elements.map((e) => e.id)).toEqual(['f', 'isi']);
    expect(frameScene(s, WHOLE_BOARD).elements.map((e) => e.id)).toEqual(['f', 'isi', 'luar']);
  });
});

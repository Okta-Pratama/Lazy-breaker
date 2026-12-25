import { describe, expect, it } from 'vitest';
import type { Scene, SceneElement } from './blb';
import { frameScene } from './frames';
import {
  deleteLayer,
  findLayer,
  lockLayer,
  moveLayer,
  readLayers,
  renameLayer,
  resolveDrop,
  selectedLayerIds,
  hideLayer,
  type Layer,
} from './layers';
import { mergeScenes } from './merge';

const el = (id: string, extra: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 10,
  height: 10,
  opacity: 100,
  locked: false,
  groupIds: [],
  frameId: null,
  ...extra,
});
const stamp = { nonce: 7, now: 1000 };
const ids = (elements: readonly SceneElement[] | null) => elements?.map((e) => e.id).join(' ');
const outline = (layers: Layer[]): string =>
  layers.map((l) => l.id + (l.children.length ? `(${outline(l.children)})` : '')).join(' ');

/** Belakang ke depan: latar, isi bingkai A (tombol = kelompok), bingkai A, bingkai B, coretan. */
const board = () => [
  el('bg'),
  el('title', { type: 'text', text: 'Masuk', frameId: 'A', x: 110, y: 20 }),
  el('box', { frameId: 'A', groupIds: ['g'], x: 120, y: 50 }),
  el('label', { type: 'text', text: 'Kirim', frameId: 'A', groupIds: ['g'], x: 122, y: 52 }),
  el('A', { type: 'frame', name: 'Halaman Masuk', x: 100, width: 100, height: 200 }),
  el('B', { type: 'frame', name: null, x: 300, width: 100, height: 200 }),
  el('pen', { type: 'freedraw' }),
];
const get = (elements: SceneElement[], id: string) => {
  const found = findLayer(readLayers(elements), id);
  if (!found) throw new Error(`lapisan ${id} tidak ada`);
  return found.layer;
};
const one = (elements: readonly SceneElement[] | null, id: string) =>
  elements?.find((e) => e.id === id) as SceneElement;

describe('readLayers', () => {
  it('bingkai → kelompok → elemen, yang paling depan di atas', () => {
    expect(outline(readLayers(board()))).toBe('pen B A(group:g:A(label box) title) bg');
  });

  it('nama bingkai, isi teks, dan jenis dibaca; yang terhapus dilewati', () => {
    const elements = [...board(), el('gone', { isDeleted: true })];
    expect(get(elements, 'A')).toMatchObject({ kind: 'frame', name: 'Halaman Masuk' });
    expect(get(elements, 'group:g:A')).toMatchObject({ kind: 'group', name: '', text: 'Kirim' });
    expect(get(elements, 'title')).toMatchObject({ kind: 'element', type: 'text', text: 'Masuk' });
    expect(findLayer(readLayers(elements), 'gone')).toBeNull();
  });

  it('teks di dalam bentuk ikut bentuknya, bukan baris sendiri', () => {
    const elements = [el('box'), el('t', { type: 'text', text: 'Halo', containerId: 'box' })];
    const [box, ...rest] = readLayers(elements);
    expect(rest).toHaveLength(0);
    expect(box).toMatchObject({
      id: 'box',
      text: 'Halo',
      elementIds: ['box', 't'],
      selectIds: ['box'],
    });
  });

  it('kelompok bersarang, dan kelompok berisi satu benda tampil sebagai benda itu', () => {
    const elements = [
      el('a', { groupIds: ['in', 'out'] }),
      el('b', { groupIds: ['in', 'out'] }),
      el('c', { groupIds: ['out'] }),
      el('d', { groupIds: ['solo'] }),
    ];
    expect(outline(readLayers(elements))).toBe('d group:out:(c group:in:(b a))');
  });

  it('nama bawaan kelompok memakai tulisan yang digambar lebih dulu', () => {
    const elements = [
      el('judul', { type: 'text', text: 'Email', groupIds: ['g'] }),
      el('isi', { type: 'text', text: 'Tulis di sini', groupIds: ['g'] }),
    ];
    expect(readLayers(elements)[0]?.text).toBe('Email');
  });

  it('tabel dan rumus dikenali jenisnya', () => {
    const lbTable = { id: 't', rows: 1, cols: 2 };
    const elements = [
      el('c1', { groupIds: ['g'], customData: { lbTable } }),
      el('c2', { groupIds: ['g'], customData: { lbTable } }),
      el('f', { type: 'image', customData: { lbFormula: { latex: 'x^2' } } }),
    ];
    expect(readLayers(elements).map((l) => l.type)).toEqual(['formula', 'table']);
  });

  it('bingkai yang sudah dihapus tidak menyembunyikan isinya dari daftar', () => {
    expect(outline(readLayers([el('x', { frameId: 'hilang' })]))).toBe('x');
  });
});

describe('selectedLayerIds', () => {
  it('memilih baris teratas yang seluruh isinya terpilih', () => {
    const layers = readLayers(board());
    expect(selectedLayerIds(layers, new Set(['box', 'label']))).toEqual(['group:g:A']);
    expect(selectedLayerIds(layers, new Set(['box']))).toEqual(['box']);
    expect(selectedLayerIds(layers, new Set(['A', 'pen']))).toEqual(['pen', 'A']);
    expect(selectedLayerIds(layers, new Set())).toEqual([]);
  });
});

describe('moveLayer', () => {
  it('mengubah urutan di tempat yang sama, isi kelompok ikut utuh', () => {
    const next = moveLayer(board(), 'title', { parent: 'A', above: 'group:g:A' }, stamp);
    expect(ids(next)).toBe('bg box label title A B pen');
    const back = moveLayer(board(), 'group:g:A', { parent: 'A', above: null }, stamp);
    expect(ids(back)).toBe('bg box label title A B pen');
  });

  it('bingkai pindah bersama seluruh isinya', () => {
    const next = moveLayer(board(), 'A', { parent: null, above: 'B' }, stamp);
    expect(ids(next)).toBe('bg B title box label A pen');
    expect(ids(moveLayer(board(), 'A', { parent: null, above: null }, stamp))).toBe(
      'title box label A bg B pen',
    );
  });

  it('pindah ke bingkai lain: letaknya di bingkai tetap sama, versinya naik', () => {
    const next = moveLayer(board(), 'group:g:A', { parent: 'B', above: null }, stamp);
    expect(ids(next)).toBe('bg title A box label B pen');
    expect(one(next, 'box')).toMatchObject({
      frameId: 'B',
      x: 320,
      y: 50,
      version: 2,
      versionNonce: 7,
    });
    expect(one(next, 'label')).toMatchObject({ frameId: 'B', x: 322, y: 52 });
    expect(one(next, 'title').version).toBe(1);
  });

  it('dari luar bingkai: ditaruh sampai terlihat di dalam bingkainya', () => {
    const next = moveLayer(board(), 'pen', { parent: 'B', above: null }, stamp);
    const pen = one(next, 'pen');
    expect(pen.frameId).toBe('B');
    expect(pen.x as number).toBeGreaterThanOrEqual(300);
    expect((pen.x as number) + 10).toBeLessThanOrEqual(400);
  });

  it('keluar dari bingkai tidak menggeser letaknya', () => {
    const next = moveLayer(board(), 'title', { parent: null, above: 'pen' }, stamp);
    expect(ids(next)).toBe('bg box label A B pen title');
    expect(one(next, 'title')).toMatchObject({ frameId: null, x: 110, y: 20 });
  });

  it('menolak yang tidak masuk akal, dan null bila tidak ada yang berubah', () => {
    expect(moveLayer(board(), 'A', { parent: 'B', above: null }, stamp)).toBeNull();
    expect(moveLayer(board(), 'box', { parent: null, above: null }, stamp)).toBeNull();
    expect(moveLayer(board(), 'pen', { parent: null, above: 'B' }, stamp)).toBeNull();
    expect(moveLayer(board(), 'tidak-ada', { parent: null, above: null }, stamp)).toBeNull();
  });

  it('urutan baru tetap benar setelah digabung dengan perubahan perangkat lain', () => {
    const scene = (elements: SceneElement[]): Scene => ({ elements, appState: {}, files: {} });
    const indexed = (list: readonly SceneElement[]) =>
      list.map((e, i) => ({ ...e, index: `a${String(i)}` }));
    const base = indexed(board());
    const moved = moveLayer(base, 'pen', { parent: null, above: null }, stamp) ?? [];
    // Excalidraw memberi index baru pada yang dipindah.
    const local = moved.map((e) => (e.id === 'pen' ? { ...e, index: 'Zz', version: 2 } : e));
    const server = base.map((e) => (e.id === 'title' ? { ...e, text: 'Daftar', version: 2 } : e));
    const { scene: merged, conflicts } = mergeScenes(scene(base), scene(local), scene(server));
    expect(conflicts).toEqual([]);
    expect(ids(merged.elements)).toBe('pen bg title box label A B');
    expect(one(merged.elements, 'title').text).toBe('Daftar');
  });
});

describe('resolveDrop', () => {
  const layers = readLayers(board());
  it('sebelum, sesudah, dan ke dalam bingkai', () => {
    expect(resolveDrop(layers, 'pen', 'title', 'before')).toEqual({ parent: 'A', above: 'title' });
    expect(resolveDrop(layers, 'pen', 'title', 'after')).toEqual({ parent: 'A', above: null });
    expect(resolveDrop(layers, 'pen', 'B', 'inside')).toEqual({ parent: 'B', above: null });
    expect(resolveDrop(layers, 'pen', 'A', 'inside')).toEqual({ parent: 'A', above: 'group:g:A' });
    expect(resolveDrop(layers, 'bg', 'pen', 'after')).toEqual({ parent: null, above: 'B' });
  });
  it('naik ke tempat terdekat yang boleh: kelompok lain tidak disisipi, bingkai tidak bersarang', () => {
    expect(resolveDrop(layers, 'pen', 'box', 'before')).toEqual({
      parent: 'A',
      above: 'group:g:A',
    });
    expect(resolveDrop(layers, 'B', 'title', 'before')).toEqual({ parent: null, above: 'A' });
    expect(resolveDrop(layers, 'box', 'label', 'before')).toEqual({
      parent: 'group:g:A',
      above: 'label',
    });
    expect(resolveDrop(layers, 'box', 'pen', 'before')).toBeNull();
    expect(resolveDrop(layers, 'A', 'title', 'before')).toBeNull();
  });
});

describe('hideLayer', () => {
  it('sembunyi lalu tampil kembali persis seperti semula', () => {
    const start = board().map((e) => (e.id === 'box' ? { ...e, opacity: 40, locked: true } : e));
    const hidden = hideLayer(start, 'group:g:A', true, stamp) ?? [];
    expect(one(hidden, 'box')).toMatchObject({ opacity: 0, locked: true, version: 2 });
    expect(one(hidden, 'label')).toMatchObject({ opacity: 0, locked: true });
    expect(get(hidden, 'group:g:A').hidden).toBe(true);
    const shown = hideLayer(hidden, 'group:g:A', false, stamp) ?? [];
    expect(one(shown, 'box')).toMatchObject({ opacity: 40, locked: true });
    expect(one(shown, 'label')).toMatchObject({ opacity: 100, locked: false });
    expect(one(shown, 'label').customData).toBeUndefined();
    expect(get(shown, 'group:g:A').hidden).toBe(false);
  });

  it('isi yang disembunyikan sendiri tetap tersembunyi setelah bingkainya ditampilkan', () => {
    const step1 = hideLayer(board(), 'title', true, stamp) ?? [];
    const step2 = hideLayer(step1, 'A', true, stamp) ?? [];
    expect(get(step2, 'A').hidden).toBe(true);
    const step3 = hideLayer(step2, 'A', false, stamp) ?? [];
    expect(get(step3, 'title').hidden).toBe(true);
    expect(get(step3, 'A').hidden).toBe(false);
    expect(one(step3, 'box').opacity).toBe(100);
  });

  it('salinan yang tandanya milik benda lain tetap bisa ditampilkan', () => {
    const copy = el('salin', {
      opacity: 0,
      locked: true,
      customData: { lbHidden: { by: 'asli', opacity: 80, locked: false } },
    });
    expect(one(hideLayer([copy], 'salin', false, stamp), 'salin').opacity).toBe(80);
  });

  it('bingkai tersembunyi tetap tergambar untuk sampul kartu', () => {
    const hidden = hideLayer(board(), 'A', true, stamp) ?? [];
    const drawn = frameScene({ elements: hidden, appState: {}, files: {} }, 'A');
    expect(drawn.elements.every((e) => e.opacity === 100)).toBe(true);
  });
});

describe('lockLayer, renameLayer, deleteLayer', () => {
  it('mengunci seluruh isinya; pada yang tersembunyi berlaku setelah ditampilkan', () => {
    const locked = lockLayer(board(), 'A', true, stamp) ?? [];
    expect(get(locked, 'A').locked).toBe(true);
    expect(one(locked, 'label').locked).toBe(true);
    expect(one(locked, 'pen').locked).toBe(false);
    const hidden = hideLayer(board(), 'pen', true, stamp) ?? [];
    const both = lockLayer(hidden, 'pen', true, stamp) ?? [];
    expect(one(hideLayer(both, 'pen', false, stamp), 'pen').locked).toBe(true);
  });

  it('nama bingkai, kelompok, dan elemen; kosong = kembali ke nama bawaan', () => {
    let next = renameLayer(board(), 'A', '  Login ', stamp) ?? [];
    expect(one(next, 'A').name).toBe('Login');
    next = renameLayer(next, 'group:g:A', 'Tombol Masuk', stamp) ?? [];
    expect(get(next, 'group:g:A').name).toBe('Tombol Masuk');
    next = renameLayer(next, 'pen', 'Coretan ide', stamp) ?? [];
    expect(get(next, 'pen').name).toBe('Coretan ide');
    next = renameLayer(next, 'pen', ' ', stamp) ?? [];
    expect(get(next, 'pen').name).toBe('');
    expect(renameLayer(next, 'pen', '', stamp)).toBeNull();
  });

  it('menghapus beserta isinya', () => {
    const next = deleteLayer(board(), 'A', stamp) ?? [];
    expect(outline(readLayers(next))).toBe('pen B bg');
    expect(next).toHaveLength(7);
  });
});

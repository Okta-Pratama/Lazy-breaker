import { describe, expect, it } from 'vitest';
import type { Scene, SceneElement } from './blb';
import { catchUpCanvas, conflictCopyTitle, mergeScenes } from './merge';

const el = (id: string, version = 1, extra: Partial<SceneElement> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version,
  versionNonce: version * 100,
  isDeleted: false,
  ...extra,
});

const scene = (elements: SceneElement[], extra: Partial<Scene> = {}): Scene => ({
  elements,
  appState: {},
  files: {},
  ...extra,
});

const ids = (s: Scene) => s.elements.map((e) => `${e.id}@${String(e.version)}`);

describe('mergeScenes dengan base', () => {
  const base = scene([el('a'), el('b'), el('c')]);

  it('tidak ada perubahan → sama dengan server', () => {
    const r = mergeScenes(base, base, base);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene)).toEqual(['a@1', 'b@1', 'c@1']);
  });

  it('elemen berbeda diubah di dua tempat → keduanya diambil', () => {
    const local = scene([el('a', 2), el('b'), el('c')]);
    const server = scene([el('a'), el('b', 3), el('c')]);
    const r = mergeScenes(base, local, server);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene)).toEqual(['a@2', 'b@3', 'c@1']);
  });

  it('tambah di dua tempat → semua elemen baru ada', () => {
    const local = scene([el('a'), el('b'), el('c'), el('L')]);
    const server = scene([el('a'), el('b'), el('c'), el('S')]);
    const r = mergeScenes(base, local, server);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene).sort()).toEqual(['L@1', 'S@1', 'a@1', 'b@1', 'c@1']);
  });

  it('hapus di satu tempat, elemen tak tersentuh di tempat lain → terhapus', () => {
    const local = scene([el('a'), el('c')]); // b dihapus lokal
    const server = scene([el('a'), el('b'), el('c'), el('S')]);
    const r = mergeScenes(base, local, server);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene)).toEqual(['a@1', 'c@1', 'S@1']);
  });

  it('tombstone isDeleted diperlakukan sama dengan hilang', () => {
    const local = scene([el('a'), el('b', 2, { isDeleted: true }), el('c')]);
    const r = mergeScenes(base, local, base);
    expect(ids(r.scene)).toEqual(['a@1', 'c@1']);
  });

  it('elemen yang sama diubah berbeda di dua tempat → bentrok', () => {
    const local = scene([el('a', 2), el('b'), el('c')]);
    const server = scene([el('a', 3), el('b'), el('c')]);
    expect(mergeScenes(base, local, server).conflicts).toEqual(['a']);
  });

  it('diubah di satu tempat, dihapus di tempat lain → bentrok', () => {
    const local = scene([el('a', 2), el('b'), el('c')]);
    const server = scene([el('b'), el('c')]);
    expect(mergeScenes(base, local, server).conflicts).toEqual(['a']);
  });

  it('perubahan identik di dua tempat → bukan bentrok', () => {
    const local = scene([el('a', 2), el('b'), el('c')]);
    const r = mergeScenes(base, local, local);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene)).toEqual(['a@2', 'b@1', 'c@1']);
  });

  it('dihapus di dua tempat → hilang, bukan bentrok', () => {
    const both = scene([el('a'), el('c')]);
    const r = mergeScenes(base, both, both);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene)).toEqual(['a@1', 'c@1']);
  });
});

describe('mergeScenes tanpa base (versi dasar tidak diketahui)', () => {
  it('versi elemen lebih tinggi menang; elemen yang hanya ada di satu sisi diambil', () => {
    const local = scene([el('a', 4), el('L')]);
    const server = scene([el('a', 2), el('S')]);
    const r = mergeScenes(null, local, server);
    expect(r.conflicts).toEqual([]);
    expect(ids(r.scene).sort()).toEqual(['L@1', 'S@1', 'a@4']);
  });

  it('versi sama tetapi isi berbeda → bentrok', () => {
    const local = scene([el('a', 2, { versionNonce: 1 })]);
    const server = scene([el('a', 2, { versionNonce: 2 })]);
    expect(mergeScenes(null, local, server).conflicts).toEqual(['a']);
  });
});

describe('urutan & bagian lain scene', () => {
  it('urutan mengikuti index pecahan bila semua elemen punya', () => {
    const base = scene([el('a', 1, { index: 'a0' }), el('b', 1, { index: 'a1' })]);
    const local = scene([...base.elements, el('L', 1, { index: 'a0V' })]);
    const server = scene([el('a', 1, { index: 'a0' }), el('b', 2, { index: 'Zz' })]);
    const r = mergeScenes(base, local, server);
    expect(r.scene.elements.map((e) => e.id)).toEqual(['b', 'a', 'L']);
  });

  it('tanpa index: urutan server, elemen lokal baru disisipkan setelah tetangganya', () => {
    const base = scene([el('a'), el('b')]);
    const local = scene([el('N0'), el('a'), el('L'), el('b')]);
    const server = scene([el('a'), el('b'), el('S')]);
    const r = mergeScenes(base, local, server);
    expect(r.scene.elements.map((e) => e.id)).toEqual(['N0', 'a', 'L', 'b', 'S']);
  });

  it('gambar efek ikut sisi yang bendanya terpakai dan tidak pernah bentrok', () => {
    const item = (id: string, version: number, nonce: number, extra = {}) => ({
      id,
      type: 'rectangle',
      version,
      versionNonce: nonce,
      isDeleted: false,
      ...extra,
    });
    const at = (host: [number, number], fx: [number, number] | null, other: [number, number]) => ({
      elements: [
        ...(fx ? [item('fx-a', ...fx, { customData: { lbFxOf: 'a' } })] : []),
        item('a', ...host),
        item('b', ...other),
      ],
      files: {},
      appState: {},
    });
    const base = at([1, 1], [1, 1], [1, 1]);
    const merged = mergeScenes(base, at([2, 5], [2, 6], [1, 1]), at([1, 1], [2, 9], [2, 7]));
    expect(merged.conflicts).toEqual([]);
    const nonces = merged.scene.elements.map((e) => [e.id, e.versionNonce]);
    expect(Object.fromEntries(nonces)).toEqual({ 'fx-a': 6, a: 5, b: 7 });
    const deleted = { elements: [item('b', 1, 1)], files: {}, appState: {} };
    expect(mergeScenes(base, base, deleted).scene.elements.map((e) => e.id)).toEqual(['b']);
  });

  it('warna proyek: yang hanya diubah di server tidak tertimpa salinan lama', () => {
    const at = (lbColors?: string[]) => ({
      elements: [],
      files: {},
      appState: lbColors ? { lbColors } : {},
    });
    const colors = (...[b, l, s]: Parameters<typeof mergeScenes>) =>
      mergeScenes(b, l, s).scene.appState.lbColors;
    expect(colors(at(['#a']), at(['#a']), at(['#a', '#b']))).toEqual(['#a', '#b']);
    expect(colors(at(['#a']), at([]), at(['#a', '#b']))).toEqual([]);
    expect(colors(at(), at(), at(['#b']))).toEqual(['#b']);
    expect(colors(null, at(['#a']), at(['#b']))).toEqual(['#a']);
  });

  it('file digabung (lokal menang untuk id sama), appState dari lokal', () => {
    const f = (id: string, created: number) => ({ id, mimeType: 'image/png', created });
    const local = scene([], {
      files: { x: f('x', 2), l: f('l', 1) },
      appState: { viewBackgroundColor: '#111' },
    });
    const server = scene([], {
      files: { x: f('x', 1), s: f('s', 1) },
      appState: { viewBackgroundColor: '#222' },
    });
    const r = mergeScenes(null, local, server);
    expect(r.scene.files).toEqual({ x: f('x', 2), l: f('l', 1), s: f('s', 1) });
    expect(r.scene.appState).toEqual({ viewBackgroundColor: '#111' });
  });
});

describe('conflictCopyTitle', () => {
  it('menambahkan label di belakang judul', () => {
    expect(conflictCopyTitle('Catatan', 'salinan konflik, 7 Des 14.20')).toBe(
      'Catatan (salinan konflik, 7 Des 14.20)',
    );
  });

  it('judul kosong memakai cadangan', () => {
    expect(conflictCopyTitle('  ', 'salinan konflik', { fallback: 'Tanpa judul' })).toBe(
      'Tanpa judul (salinan konflik)',
    );
  });

  it('judul panjang dipotong supaya total tidak melewati batas', () => {
    const title = conflictCopyTitle('x'.repeat(300), 'salinan', { maxLength: 40 });
    expect(title).toHaveLength(40);
    expect(title.endsWith('… (salinan)')).toBe(true);
  });
});

describe('catchUpCanvas', () => {
  const at = (id: string, version: number, index: string, isDeleted = false) =>
    el(id, version, { index, isDeleted });
  const board = (...elements: SceneElement[]) => scene(elements);

  it('kanvas menerima benda perangkat lain tanpa kehilangan yang baru saja digambar', () => {
    const from = board(at('a', 1, 'a1'), at('b', 1, 'a2'));
    const to = board(at('a', 1, 'a1'), at('b', 2, 'a2'), at('z', 1, 'a4'));
    const canvas = board(at('a', 5, 'a1'), at('b', 1, 'a2'), at('baru', 1, 'a3'));
    const next = catchUpCanvas(from, canvas, to);
    expect(next.elements.map((e) => [e.id, e.version])).toEqual([
      ['a', 5],
      ['b', 2],
      ['baru', 1],
      ['z', 1],
    ]);
  });

  it('benda yang dihapus tetap terhapus, dan bekasnya disimpan supaya bisa diurungkan', () => {
    const from = board(at('a', 1, 'a1'), at('b', 1, 'a2'));
    const canvas = board(at('a', 2, 'a1', true), at('b', 1, 'a2'));
    const next = catchUpCanvas(from, canvas, board(...from.elements, at('z', 1, 'a3')));
    expect(next.elements.map((e) => [e.id, e.isDeleted])).toEqual([
      ['a', true],
      ['b', false],
      ['z', false],
    ]);
  });

  it('benda yang dihapus di perangkat lain ikut hilang dari kanvas', () => {
    const from = board(at('a', 1, 'a1'), at('b', 1, 'a2'));
    const next = catchUpCanvas(from, board(...from.elements), board(at('b', 1, 'a2')));
    expect(next.elements.map((e) => e.id)).toEqual(['b']);
  });
});

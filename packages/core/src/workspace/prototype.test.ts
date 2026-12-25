import { describe, expect, it } from 'vitest';
import { settleLayouts } from './arrange';
import type { SceneElement } from './blb';
import { inspectPrototype, readPrototype, setLink, setStart } from './prototype';

const el = (id: string, patch: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 100,
  height: 40,
  angle: 0,
  groupIds: [],
  frameId: null,
  ...patch,
});
const stamp = { nonce: 7, now: 9 };
const must = <T>(value: T | null): T => {
  if (value === null) throw new Error('null');
  return value;
};
const page = (id: string, x: number) =>
  el(id, { type: 'frame', x, y: 0, width: 390, height: 844, name: id });
const board = () => [
  el('tombol', { x: 20, y: 100, frameId: 'awal' }),
  el('kartu', { x: 20, y: 300, height: 100, groupIds: ['g'], frameId: 'awal' }),
  el('judul', {
    type: 'text',
    x: 30,
    y: 310,
    text: 'Kelas pagi',
    groupIds: ['g'],
    frameId: 'awal',
  }),
  page('awal', 0),
  page('detail', 500),
  el('luar', { x: 2000 }),
];

describe('prototipe', () => {
  it('sambungan jadi titik ketuk di halamannya, letaknya dari pojok bingkai', () => {
    let now = must(setLink(board(), 'tombol', { to: 'detail' }, stamp));
    now = must(setLink(now, 'group:g:awal', { to: 'detail', move: 'slide-left' }, stamp));
    const { start, pages } = must(readPrototype(now));
    expect(start).toBe('awal');
    expect(pages.map((p) => [p.id, p.spots.length])).toEqual([
      ['awal', 2],
      ['detail', 0],
    ]);
    expect(pages[0]?.spots).toMatchObject([
      { x: 20, y: 100, width: 100, height: 40, link: { to: 'detail', move: 'instant' } },
      { name: 'Kelas pagi', x: 20, y: 300, link: { move: 'slide-left' } },
    ]);
    const moved = must(setLink(now, 'tombol', { move: 'dissolve' }, stamp));
    expect(inspectPrototype(moved, ['tombol']).source?.link).toEqual({
      to: 'detail',
      move: 'dissolve',
    });
    const off = must(setLink(moved, 'group:g:awal', null, stamp));
    expect(readPrototype(off)?.pages[0]?.spots).toHaveLength(1);
    expect(off.find((e) => e.id === 'kartu')?.customData).toBeUndefined();
  });

  it('hanya benda di dalam bingkai yang bisa disambungkan, dan tidak ke bingkainya sendiri', () => {
    expect(setLink(board(), 'luar', { to: 'detail' }, stamp)).toBeNull();
    expect(setLink(board(), 'tombol', { to: 'awal' }, stamp)).toBeNull();
    expect(setLink(board(), 'tombol', { move: 'dissolve' }, stamp)).toBeNull();
    expect(inspectPrototype(board(), ['luar']).source).toBeNull();
    expect(inspectPrototype(board(), ['tombol', 'judul']).source).toBeNull();
    expect(inspectPrototype(board(), ['awal']).source).toMatchObject({ frame: 'awal', link: null });
  });

  it('halaman tujuan dihapus: titiknya hilang, dan panel memberi tahu', () => {
    const now = must(setLink(board(), 'tombol', { to: 'detail' }, stamp));
    expect(inspectPrototype(now, ['tombol']).arrows).toHaveLength(1);
    const gone = now.map((e) => (e.id === 'detail' ? { ...e, isDeleted: true } : e));
    expect(readPrototype(gone)?.pages[0]?.spots).toEqual([]);
    expect(inspectPrototype(gone, ['tombol'])).toMatchObject({
      arrows: [],
      source: { broken: true },
    });
    const back = must(setLink(gone, 'tombol', { to: 'back' }, stamp));
    expect(inspectPrototype(back, ['tombol']).source).toMatchObject({ broken: false });
    expect(readPrototype(back)?.pages[0]?.spots).toHaveLength(1);
  });

  it('halaman pertama bisa dipilih; tanpa pilihan, yang paling kiri', () => {
    expect(readPrototype(board())?.start).toBe('awal');
    const now = must(setStart(board(), 'detail', stamp));
    expect(readPrototype(now)?.start).toBe('detail');
    expect(setStart(now, 'detail', stamp)).toBeNull();
    expect(readPrototype(must(setStart(now, 'awal', stamp)))?.start).toBe('awal');
    expect(readPrototype([el('a')])).toBeNull();
  });

  it('titik ketuk dipotong di tepi bingkai, dan yang di depan digambar terakhir', () => {
    const wide = [
      el('belakang', { x: -50, y: 0, width: 600, height: 200, frameId: 'awal' }),
      el('depan', { x: 10, y: 10, frameId: 'awal' }),
      page('awal', 0),
      page('detail', 500),
    ];
    const now = must(
      setLink(
        must(setLink(wide, 'belakang', { to: 'detail' }, stamp)),
        'depan',
        { to: 'back' },
        stamp,
      ),
    );
    expect(readPrototype(now)?.pages[0]?.spots).toMatchObject([
      { id: 'belakang', x: 0, width: 390 },
      { id: 'depan' },
    ]);
  });

  it('kelompok yang disalin membawa sambungannya', () => {
    const now = must(setLink(board(), 'group:g:awal', { to: 'detail' }, stamp));
    const copies = now
      .filter((e) => (e.groupIds as string[]).includes('g'))
      .map((e) => ({ ...e, id: `${e.id}-2`, groupIds: ['g2'], y: Number(e.y) + 200 }));
    const settled = must(settleLayouts([...copies, ...now], stamp));
    expect(readPrototype(settled)?.pages[0]?.spots).toHaveLength(2);
  });
});

import { describe, expect, it } from 'vitest';
import { isArranged, readLayout, setLayout, settleLayouts } from './arrange';
import type { SceneElement } from './blb';
import { readLayers } from './layers';

const el = (id: string, patch: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 20,
  height: 20,
  angle: 0,
  groupIds: [],
  frameId: null,
  boundElements: [],
  ...patch,
});
const stamp = { nonce: 7, now: 9 };
const newId = () => 'baru';
const must = <T>(value: T | null): T => {
  if (value === null) throw new Error('null');
  return value;
};
const at = (elements: readonly SceneElement[], ...ids: string[]) =>
  ids.map((id) => {
    const e = elements.find((x) => x.id === id);
    return [e?.x, e?.y];
  });
const change = (elements: readonly SceneElement[], id: string, patch: Record<string, unknown>) =>
  elements.map((e) => (e.id === id ? { ...e, ...patch } : e));

/** Tombol: kotak di belakang ikon dan tulisan. */
const button = () => [
  el('kotak', { width: 100, height: 40, groupIds: ['g'] }),
  el('ikon', { type: 'ellipse', x: 12, y: 10, groupIds: ['g'] }),
  el('teks', { type: 'text', x: 40, y: 8, width: 48, height: 24, groupIds: ['g'] }),
];
const phone = (kids: SceneElement[]) => [
  ...kids.map((e) => ({ ...e, frameId: 'hp' })),
  el('hp', { type: 'frame', x: 100, y: 50, width: 390, height: 844, name: 'HP' }),
];
const list = () =>
  phone([
    el('a', { x: 124, y: 74, width: 100, height: 40 }),
    el('b', { x: 124, y: 130, width: 100, height: 40 }),
    el('c', { x: 124, y: 186, width: 100, height: 40 }),
  ]);

describe('susun otomatis', () => {
  it('setelan awal ditebak dari letaknya, jadi menyalakannya hampir tidak menggeser apa pun', () => {
    const before = button();
    expect(readLayout(before, ['group:g:'])).toEqual({ layout: null, padded: true });
    const on = must(setLayout(before, ['group:g:'], {}, stamp, newId));
    expect(readLayout(on, ['group:g:'])?.layout).toEqual({
      dir: 'row',
      gap: 8,
      pad: 12,
      align: 'center',
    });
    expect(at(on, 'kotak', 'ikon', 'teks')).toEqual([
      [0, 0],
      [12, 14],
      [40, 12],
    ]);
    expect(on[0]).toMatchObject({ width: 100, height: 48 });
    expect(settleLayouts(on, stamp)).toBeNull();
    expect(isArranged(on, ['ikon'])).toBe(true);
    expect(isArranged(on, ['kotak', 'group:g:'])).toBe(true);
  });

  it('isi berubah: yang lain bergeser dan kotaknya ikut membesar', () => {
    const on = must(setLayout(button(), ['group:g:'], { pad: 12 }, stamp, newId));
    const wider = must(settleLayouts(change(on, 'ikon', { width: 40, height: 40 }), stamp, on));
    expect(at(wider, 'ikon', 'teks')).toEqual([
      [12, 12],
      [60, 20],
    ]);
    expect(wider[0]).toMatchObject({ x: 0, y: 0, width: 120, height: 64 });
  });

  it('bingkai: ukurannya tetap, isinya berurutan ke bawah dari tepinya', () => {
    const on = must(setLayout(list(), ['hp'], { gap: 10, pad: 16 }, stamp, newId));
    expect(at(on, 'a', 'b', 'c')).toEqual([
      [116, 66],
      [116, 116],
      [116, 166],
    ]);
    expect(on.at(-1)).toMatchObject({ width: 390, height: 844 });
    const right = must(setLayout(on, ['hp'], { align: 'end' }, stamp, newId));
    expect(at(right, 'a')).toEqual([[374, 66]]);
  });

  it('ditarik ke tempat lain: urutannya berganti; ditarik keluar bingkai: dibiarkan', () => {
    const on = must(setLayout(list(), ['hp'], { gap: 10, pad: 16 }, stamp, newId));
    const swapped = must(settleLayouts(change(on, 'a', { x: 130, y: 140 }), stamp, on));
    expect(at(swapped, 'b', 'a', 'c')).toEqual([
      [116, 66],
      [116, 116],
      [116, 166],
    ]);
    expect(settleLayouts(swapped, stamp)).toBeNull();
    const out = must(settleLayouts(change(on, 'a', { x: 900, y: 140, frameId: null }), stamp, on));
    expect(at(out, 'a', 'b', 'c')).toEqual([
      [900, 140],
      [116, 66],
      [116, 116],
    ]);
  });

  it('yang dihapus lalu diurungkan kembali ke gilirannya; yang baru masuk menurut letaknya', () => {
    const on = must(setLayout(list(), ['hp'], { gap: 10, pad: 16 }, stamp, newId));
    const gone = must(settleLayouts(change(on, 'a', { isDeleted: true }), stamp, on));
    expect(at(gone, 'b', 'c')).toEqual([
      [116, 66],
      [116, 116],
    ]);
    const back = must(settleLayouts(change(gone, 'a', { isDeleted: false }), stamp, gone));
    expect(at(back, 'a', 'b', 'c')).toEqual(at(on, 'a', 'b', 'c'));
    const fresh = el('d', { x: 120, y: 110, width: 50, height: 10, frameId: 'hp' });
    const added = must(settleLayouts([fresh, ...on], stamp, on));
    expect(at(added, 'a', 'd', 'b')).toEqual([
      [116, 66],
      [116, 116],
      [116, 136],
    ]);
  });

  it('tanpa kotak di belakang: sudut awalnya tetap saat satu benda ditarik', () => {
    const loose = [el('a'), el('b', { x: 30 }), el('c', { x: 60 })];
    const on = must(setLayout(loose, ['a', 'b', 'c'], {}, stamp, newId));
    expect(readLayers(on)).toMatchObject([{ kind: 'group', groupId: 'baru' }]);
    expect(readLayout(on, ['group:baru:'])).toMatchObject({
      padded: false,
      layout: { dir: 'row', gap: 10 },
    });
    const swapped = must(settleLayouts(change(on, 'a', { x: 45, y: 90 }), stamp, on));
    expect(at(swapped, 'b', 'a', 'c')).toEqual([
      [0, 0],
      [30, 0],
      [60, 0],
    ]);
    // Seluruh kelompoknya dipindah: urutan dan jaraknya tetap.
    const all = on.map((e) => ({ ...e, x: Number(e.x) + 500 }));
    expect(settleLayouts(all, stamp, on)).toBeNull();
  });

  it('tanpa kotak di belakang: benda baru di depan lalu diurungkan, sisanya kembali ke tempatnya', () => {
    const items = [el('a', { x: 50, groupIds: ['g'] }), el('b', { x: 90, groupIds: ['g'] })];
    const tidy = must(setLayout(items, ['group:g:'], { dir: 'row', gap: 8 }, stamp, newId));
    const added = [...tidy, el('c', { x: 0, width: 10, height: 10, groupIds: ['g'] })];
    const now = must(settleLayouts(added, stamp, tidy));
    expect(at(now, 'c', 'a', 'b').map(([x]) => x)).toEqual([50, 68, 96]);
    const undone = must(settleLayouts(change(now, 'c', { isDeleted: true }), stamp, now));
    expect(at(undone, 'a', 'b').map(([x]) => x)).toEqual([50, 78]);
  });

  it('kelompok di dalam kelompok dirapikan dari yang paling dalam', () => {
    const inner = must(setLayout(button(), ['group:g:'], { pad: 10, gap: 10 }, stamp, newId));
    const framed = phone(inner);
    const extra = el('d', { x: 110, y: 200, frameId: 'hp' });
    const on = must(
      setLayout([...framed, extra], ['hp'], { pad: 0, gap: 5, align: 'start' }, stamp, newId),
    );
    expect(at(on, 'kotak', 'd')).toEqual([
      [100, 50],
      [100, 99],
    ]);
    const taller = must(settleLayouts(change(on, 'teks', { height: 50 }), stamp, on));
    expect(at(taller, 'kotak', 'd')).toEqual([
      [100, 50],
      [100, 125],
    ]);
  });

  it('salinan memakai id kelompok baru tetapi tetap bernama dan tersusun', () => {
    const on = must(setLayout(button(), ['group:g:'], {}, stamp, newId)).map((e) => ({
      ...e,
      customData: { ...(e.customData as object), lbGroupNames: { g: 'Tombol beli' } },
    }));
    const copies = on.map((e) => ({
      ...e,
      id: `${e.id}2`,
      x: Number((e as SceneElement).x) + 300,
      groupIds: ['h'],
    }));
    const next = must(settleLayouts([...on, ...copies], stamp));
    expect(readLayers(next).map((l) => l.name)).toEqual(['Tombol beli', 'Tombol beli']);
    expect(readLayout(next, ['group:h:'])?.layout).toMatchObject({ dir: 'row' });
    expect(at(next, 'kotak2', 'ikon2')).toEqual([
      [300, 0],
      [312, 14],
    ]);
  });

  it('Urungkan hanya mengembalikan benda yang ditarik; urutan lamanya tetap terbaca', () => {
    const sizes = [100, 20, 60, 35];
    const kids = sizes.map((height, i) =>
      el(`k${i}`, { x: 124, y: 74 + i * 200, width: 80, height }),
    );
    const on = must(setLayout(phone(kids), ['hp'], { gap: 7, pad: 9 }, stamp, newId));
    for (const [i] of sizes.entries())
      for (const y of [-40, 60, 95, 130, 170, 205, 240, 300, 400]) {
        const id = `k${i}`;
        const dragged = change(on, id, { x: 140, y });
        const dropped = settleLayouts(dragged, stamp, on) ?? dragged;
        const [[x0, y0] = []] = at(on, id);
        const undone = change(dropped, id, { x: x0, y: y0 });
        const back = settleLayouts(undone, stamp, dropped) ?? undone;
        expect(at(back, 'k0', 'k1', 'k2', 'k3'), `${id} ke ${y}`).toEqual(
          at(on, 'k0', 'k1', 'k2', 'k3'),
        );
      }
  });

  it('arah diganti: urutannya tetap; yang dikunci tidak ikut berbaris', () => {
    const on = must(setLayout(list(), ['hp'], { dir: 'row', gap: 10, pad: 16 }, stamp, newId));
    expect(at(on, 'a', 'b', 'c')).toEqual([
      [116, 66],
      [226, 66],
      [336, 66],
    ]);
    const held = change(on, 'b', { locked: true, x: 300, y: 800 });
    const next = must(settleLayouts(held, stamp, on));
    expect(at(next, 'a', 'b', 'c')).toEqual([
      [116, 66],
      [300, 800],
      [226, 66],
    ]);
  });

  it('setelan diganti: hasilnya sudah rapi, juga bila dibandingkan dengan susunan sebelumnya', () => {
    const kids = [100, 20, 60].map((height, i) =>
      el(`k${i}`, { x: 124, y: 74 + i * 200, width: 80 - i * 25, height }),
    );
    let now = must(setLayout(phone(kids), ['hp'], {}, stamp, newId));
    for (const patch of [
      { dir: 'row' as const },
      { gap: 90 },
      { align: 'end' as const },
      { dir: 'column' as const, gap: 0 },
      { pad: 300 },
    ]) {
      const next = must(setLayout(now, ['hp'], patch, stamp, newId));
      expect(settleLayouts(next, stamp, now)).toBeNull();
      expect(settleLayouts(next, stamp)).toBeNull();
      now = next;
    }
    expect(at(now, 'k0', 'k1', 'k2').map(([, y]) => y)).toEqual([350, 450, 470]);
  });

  /** Isian: label, kotak, dan tulisan contoh di atas kotaknya. */
  const field = () => [
    el('label', { type: 'text', width: 60, height: 20, groupIds: ['g'] }),
    el('kotak', { y: 28, width: 200, height: 48, groupIds: ['g'] }),
    el('contoh', { type: 'text', x: 14, y: 41, width: 90, height: 20, groupIds: ['g'] }),
  ];

  it('yang menumpang di atas kotak ikut kotaknya, juga saat tumbuh melewatinya', () => {
    const on = must(setLayout(field(), ['group:g:'], { gap: 20 }, stamp, newId));
    expect(at(on, 'label', 'kotak', 'contoh')).toEqual([
      [0, 0],
      [0, 40],
      [14, 53],
    ]);
    const long = must(settleLayouts(change(on, 'label', { height: 50 }), stamp, on));
    expect(at(long, 'kotak', 'contoh')).toEqual([
      [0, 70],
      [14, 83],
    ]);
    const grown = change(long, 'contoh', { width: 400, height: 90 });
    expect(settleLayouts(grown, stamp, long)).toBeNull();
    const shifted = must(settleLayouts(change(grown, 'label', { height: 20 }), stamp, grown));
    expect(at(shifted, 'contoh')).toEqual([[14, 53]]);
  });

  it('kotak dan tumpangannya kembali persis setelah ditarik, dihapus, atau dilepas lalu diurungkan', () => {
    const on = must(setLayout(phone(field()), ['hp'], { gap: 10, pad: 20 }, stamp, newId));
    const loose = must(
      setLayout(
        phone(field().map((e) => ({ ...e, groupIds: [] }))),
        ['hp'],
        { gap: 10 },
        stamp,
        newId,
      ),
    );
    const all = ['label', 'kotak', 'contoh'];
    expect(at(on, ...all)[2]).toEqual([134, 111]);
    const steps: [string, Record<string, unknown>][] = [
      ['kotak', { isDeleted: true }],
      ['contoh', { isDeleted: true }],
      ['label', { isDeleted: true }],
      ['kotak', { x: 150, y: 40 }],
      ['contoh', { x: 400, y: 700 }],
      ['contoh', { x: 150, y: 400 }],
      ['label', { x: 150, y: 400 }],
    ];
    for (const [id, patch] of steps) {
      const done = change(loose, id, patch);
      const after = settleLayouts(done, stamp, loose) ?? done;
      const original = loose.find((e) => e.id === id) as SceneElement;
      const back = Object.fromEntries(Object.keys(patch).map((k) => [k, original[k]]));
      const undone = change(after, id, back);
      const result = settleLayouts(undone, stamp, after) ?? undone;
      expect(at(result, ...all), `${id} ${JSON.stringify(patch)}`).toEqual(at(loose, ...all));
    }
  });

  it('ikon dan bentuk dari garis saja tidak bisa disusun', () => {
    const icon = [
      el('a', { type: 'line', groupIds: ['g'] }),
      el('b', { type: 'line', x: 30, groupIds: ['g'] }),
    ];
    expect(readLayout(icon, ['group:g:'])).toBeNull();
    const badge = [el('c', { type: 'ellipse', width: 60, height: 60, groupIds: ['g'] }), ...icon];
    expect(readLayout(badge, ['group:g:'])).toBeNull();
  });

  it('dimatikan: isinya tetap di tempat; benda tunggal dan tabel tidak bisa disusun', () => {
    const on = must(setLayout(list(), ['hp'], { gap: 10 }, stamp, newId));
    const off = must(setLayout(on, ['hp'], null, stamp, newId));
    expect(at(off, 'a', 'b')).toEqual(at(on, 'a', 'b'));
    expect(readLayout(off, ['hp'])?.layout).toBeNull();
    expect(settleLayouts(change(off, 'a', { y: 700 }), stamp, off)).toBeNull();
    expect(readLayout(off, ['a'])).toBeNull();
    expect(readLayout(off, ['hp', 'a'])).toBeNull();
  });
});

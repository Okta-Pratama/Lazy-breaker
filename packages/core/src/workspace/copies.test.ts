import { describe, expect, it } from 'vitest';
import { setLayout, settleLayouts } from './arrange';
import type { SceneElement } from './blb';
import {
  componentRoots,
  copyOf,
  makeMain,
  matchMain,
  readComponent,
  releaseCopies,
  syncCopies,
} from './copies';
import { mergeScenes } from './merge';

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
  opacity: 100,
  backgroundColor: '#ffffff',
  groupIds: [],
  frameId: null,
  boundElements: [],
  ...patch,
});
let clock = 1;
const stamp = () => ({ nonce: (clock += 1), now: clock });
let made = 0;
const newId = () => `baru${String((made += 1))}`;
const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('kosong');
  return value;
};
const change = (elements: readonly SceneElement[], id: string, patch: Record<string, unknown>) =>
  elements.map((e) =>
    e.id === id ? { ...e, ...patch, version: e.version + 1, versionNonce: (clock += 1) } : e,
  );
const get = (elements: readonly SceneElement[], id: string) =>
  must(elements.find((e) => e.id === id));
const settle = (now: readonly SceneElement[], before: readonly SceneElement[] | null) =>
  syncCopies(now, stamp(), before) ?? [...now];

const button = () => [
  el('kotak', { groupIds: ['g'] }),
  el('teks', {
    type: 'text',
    x: 30,
    y: 8,
    width: 40,
    height: 24,
    text: 'Simpan',
    originalText: 'Simpan',
    textAlign: 'center',
    autoResize: true,
    groupIds: ['g'],
  }),
];
/** Seperti Excalidraw: id dan kelompok baru, `customData` apa adanya. */
const duplicate = (elements: readonly SceneElement[], group: string, to: string, x: number) => [
  ...elements,
  ...elements
    .filter((e) => (e.groupIds as string[]).includes(group))
    .map((e) => ({
      ...e,
      id: `${e.id}-${to}`,
      x: Number(e.x) + x,
      groupIds: (e.groupIds as string[]).map((g) => (g === group ? to : `${g}-${to}`)),
    })),
];
/** Induk dengan dua salinan, sudah rapi. */
const board = () => {
  const main = must(makeMain(button(), 'group:g:', stamp(), newId));
  return settle(duplicate(duplicate(main, 'g', 's1', 200), 'g', 's2', 400), main);
};

describe('komponen induk', () => {
  it('menyalin induk menghasilkan salinan, dan perubahan induk ikut ke semuanya', () => {
    const start = board();
    expect(readComponent(start, ['group:g:'])).toMatchObject({ kind: 'main', copies: 2 });
    expect(readComponent(start, ['group:s1:'])).toMatchObject({
      kind: 'copy',
      main: 'group:g:',
      changed: false,
    });
    expect(componentRoots(start)).toEqual({ g: 'main', s1: 'copy', s2: 'copy' });

    const red = settle(change(start, 'kotak', { backgroundColor: '#ff0000', height: 60 }), start);
    for (const id of ['kotak-s1', 'kotak-s2'])
      expect(get(red, id)).toMatchObject({ backgroundColor: '#ff0000', height: 60 });
    const moved = settle(change(red, 'teks', { x: 40, y: 20 }), red);
    expect(get(moved, 'teks-s1')).toMatchObject({ x: 240, y: 20 });
    expect(settle(moved, moved)).toEqual(moved);
  });

  it('induk digeser: salinannya diam', () => {
    const start = board();
    const both = change(change(start, 'kotak', { x: 50, y: 90 }), 'teks', { x: 80, y: 98 });
    const now = settle(both, start);
    expect(get(now, 'kotak-s1')).toMatchObject({ x: 200, y: 0 });
    expect(get(now, 'teks-s1')).toMatchObject({ x: 230, y: 8 });
  });

  it('yang dibuat berbeda di salinan tetap; bisa disamakan lagi', () => {
    const start = board();
    const own = settle(
      change(start, 'teks-s1', { text: 'Kirim', originalText: 'Kirim', width: 30, x: 235 }),
      start,
    );
    expect(readComponent(own, ['group:s1:'])?.changed).toBe(true);
    const longer = settle(
      change(own, 'teks', { text: 'Simpan dulu', originalText: 'Simpan dulu', width: 80, x: 10 }),
      own,
    );
    expect(get(longer, 'teks-s1')).toMatchObject({ text: 'Kirim', width: 30, x: 235 });
    expect(get(longer, 'teks-s2')).toMatchObject({ text: 'Simpan dulu', width: 80, x: 410 });
    const recolor = settle(change(longer, 'teks', { strokeColor: '#00f' }), longer);
    expect(get(recolor, 'teks-s1').strokeColor).toBe('#00f');

    const back = must(matchMain(recolor, 'group:s1:', stamp()));
    expect(get(back, 'teks-s1')).toMatchObject({ text: 'Simpan dulu', width: 80, x: 210 });
    expect(readComponent(back, ['group:s1:'])?.changed).toBe(false);
    expect(matchMain(back, 'group:s1:', stamp())).toBeNull();
  });

  it('bagian baru dan yang dihapus ikut; Urungkan mengembalikannya persis', () => {
    const start = board();
    const added = [
      ...start.slice(0, 1),
      el('ikon', { type: 'ellipse', x: 5, y: 5, groupIds: ['g'] }),
      ...start.slice(1),
    ];
    const now = settle(added, start);
    const copies = now.filter((e) => e.type === 'ellipse' && e.id !== 'ikon');
    expect(copies.map((e) => [e.x, e.y, e.groupIds])).toEqual([
      [205, 5, ['s1']],
      [405, 5, ['s2']],
    ]);
    expect(now.map((e) => e.type)).toEqual(Array(3).fill(['rectangle', 'ellipse', 'text']).flat());
    const undone = settle(change(now, 'ikon', { isDeleted: true }), now);
    expect(undone.filter((e) => e.type === 'ellipse' && !e.isDeleted)).toEqual([]);
    const redone = settle(change(undone, 'ikon', { isDeleted: false }), undone);
    expect(redone.filter((e) => e.type === 'ellipse' && !e.isDeleted)).toHaveLength(3);
    expect(redone).toHaveLength(now.length);
  });

  it('bagian yang dihapus di salinan tidak muncul lagi saat induknya diubah', () => {
    const start = board();
    const less = settle(change(start, 'teks-s1', { isDeleted: true }), start);
    const now = settle(change(less, 'teks', { strokeColor: '#00f' }), less);
    expect(get(now, 'teks-s1').isDeleted).toBe(true);
    expect(get(now, 'teks-s2').strokeColor).toBe('#00f');
    // Tinggal satu benda, jadi kelompoknya tampil sebagai benda itu.
    expect(readComponent(now, ['kotak-s1'])).toMatchObject({ kind: 'copy', changed: true });
    const back = must(matchMain(now, 'kotak-s1', stamp()));
    expect(get(back, 'teks-s1')).toMatchObject({ isDeleted: false, strokeColor: '#00f' });
  });

  it('warna induk diganti lalu diurungkan: semua salinan kembali', () => {
    const start = board();
    const red = settle(change(start, 'kotak', { backgroundColor: '#f00' }), start);
    const back = settle(change(red, 'kotak', { backgroundColor: '#ffffff' }), red);
    for (const id of ['kotak-s1', 'kotak-s2'])
      expect(get(back, id).backgroundColor).toBe('#ffffff');
  });

  it('urutan tumpukan di induk ikut di salinan', () => {
    const start = board();
    const [box, text, ...rest] = start;
    const now = settle([must(text), must(box), ...rest], start);
    expect(now.map((e) => e.id)).toEqual([
      'teks',
      'kotak',
      'teks-s1',
      'kotak-s1',
      'teks-s2',
      'kotak-s2',
    ]);
  });

  it('induk dihapus: salinannya jadi benda biasa; dikembalikan: ikut lagi', () => {
    const start = board();
    const gone = start.map((e) => (e.id.includes('-') ? e : { ...e, isDeleted: true }));
    const now = settle(gone, start);
    expect(now.filter((e) => !e.isDeleted)).toHaveLength(4);
    expect(readComponent(now, ['group:s1:'])).toBeNull();
    const back = settle(
      now.map((e) => (e.id.includes('-') ? e : { ...e, isDeleted: false })),
      now,
    );
    const red = settle(change(back, 'kotak', { backgroundColor: '#f00' }), back);
    expect(get(red, 'kotak-s2').backgroundColor).toBe('#f00');
  });

  it('induk dipotong lalu ditempel tetap menjadi induk', () => {
    const start = board();
    const cut = settle(
      start.map((e) => (e.id.includes('-') ? e : { ...e, isDeleted: true })),
      start,
    );
    const pasted = settle(
      [
        ...cut,
        ...start.slice(0, 2).map((e) => ({ ...e, id: `${e.id}-baru`, groupIds: ['tempel'] })),
      ],
      cut,
    );
    expect(readComponent(pasted, ['group:tempel:'])).toMatchObject({ kind: 'main', copies: 2 });
    const red = settle(change(pasted, 'kotak-baru', { backgroundColor: '#f00' }), pasted);
    expect(get(red, 'kotak-s1').backgroundColor).toBe('#f00');
  });

  it('salinan di dalam induk lain: perubahannya sampai ke salinan induk itu', () => {
    const start = board();
    const card = start.map((e) =>
      e.id.endsWith('-s1') ? { ...e, groupIds: [...(e.groupIds as string[]), 'kartu'] } : e,
    );
    card.push(el('latar', { x: 190, y: -10, width: 200, height: 80, groupIds: ['kartu'] }));
    const outer = settle(must(makeMain(card, 'group:kartu:', stamp(), newId)), start);
    const twice = settle(duplicate(outer, 'kartu', 'k2', 1000), outer);
    expect(readComponent(twice, ['group:k2:'])?.kind).toBe('copy');
    const red = settle(change(twice, 'kotak', { backgroundColor: '#f00' }), twice);
    expect(red.filter((e) => e.backgroundColor === '#f00')).toHaveLength(4);
    // Bagian baru di induk kecil juga sampai ke dalam salinan kartunya.
    const added = settle([el('ikon', { type: 'ellipse', groupIds: ['g'] }), ...red], red);
    expect(added.filter((e) => e.type === 'ellipse')).toHaveLength(4);
    expect(settle(added, added)).toEqual(added);
  });

  it('satu bentuk bertulisan bisa jadi induk; tulisannya ikut ke salinannya', () => {
    const start = must(makeMain([el('a')], 'a', stamp(), newId));
    const copy = { ...get(start, 'a'), id: 'b', x: 300 };
    const two = settle([...start, copy], start);
    expect(readComponent(two, ['b'])?.kind).toBe('copy');
    const labelled = settle(
      [
        ...change(two, 'a', { boundElements: [{ id: 't', type: 'text' }] }),
        el('t', { type: 'text', text: 'Hai', originalText: 'Hai', containerId: 'a', x: 40 }),
      ],
      two,
    );
    const text = must(labelled.find((e) => e.containerId === 'b'));
    expect(text).toMatchObject({ text: 'Hai', x: 340 });
    expect(get(labelled, 'b').boundElements).toEqual([{ id: text.id, type: 'text' }]);
  });

  it('bersama susun otomatis: salinan dengan tulisan lebih panjang tetap tersusun', () => {
    const row = must(
      setLayout(button(), ['group:g:'], { dir: 'row', gap: 8, pad: 10 }, stamp(), newId),
    );
    const main = must(makeMain(row, 'group:g:', stamp(), newId));
    const tidy = (now: SceneElement[], before: SceneElement[]) => {
      const synced = settle(now, before);
      return settleLayouts(synced, stamp(), before) ?? synced;
    };
    const two = tidy(duplicate(main, 'g', 's1', 300), main);
    const own = tidy(change(two, 'teks-s1', { originalText: 'Panjang', width: 90 }), two);
    const wide = get(own, 'kotak-s1').width;
    expect(wide).toBe(110);
    const now = tidy(must(setLayout(own, ['group:g:'], { pad: 20 }, stamp(), newId)), own);
    expect(get(now, 'kotak').width).toBe(80);
    expect(get(now, 'kotak-s1').width).toBe(130);
  });

  it('dilepas: satu salinan saja, atau semuanya lewat induknya', () => {
    const start = board();
    const one = must(releaseCopies(start, 'group:s1:', stamp()));
    expect(readComponent(one, ['group:s1:'])).toBeNull();
    expect(readComponent(one, ['group:g:'])?.copies).toBe(1);
    const red = settle(change(one, 'kotak', { backgroundColor: '#f00' }), one);
    expect(get(red, 'kotak-s1').backgroundColor).toBe('#ffffff');
    expect(componentRoots(must(releaseCopies(start, 'group:g:', stamp())))).toEqual({});
  });

  it('kelompok yang dibongkar bukan komponen lagi; bingkai dan tabel tidak bisa jadi induk', () => {
    const start = board();
    const loose = start.map((e) =>
      (e.groupIds as string[])[0] === 's1' ? { ...e, groupIds: [] } : e,
    );
    const now = settle(loose, start);
    expect(get(now, 'kotak-s1').customData).toBeUndefined();
    expect(readComponent([el('f', { type: 'frame' })], ['f'])).toBeUndefined();
    expect(makeMain(start, 'group:g:', stamp(), newId)).toBeNull();
  });

  it('bingkai yang hanya berisi komponen bukan komponen itu sendiri', () => {
    const framed = [
      ...board().map((e) => ({ ...e, frameId: 'hp' })),
      el('hp', { type: 'frame', width: 390, height: 844 }),
    ];
    expect(readComponent(framed, ['group:s1:hp'])?.main).toBe('group:g:hp');
    expect(readComponent(framed, ['hp'])).toBeUndefined();
  });

  it('Tambah salinan: di tempat kosong, dan langsung mengikuti induknya', () => {
    const main = must(makeMain(button(), 'group:g:', stamp(), newId));
    const view = { x: 0, y: 0, width: 800, height: 600 };
    const added = copyOf(main, 'group:g:', { frame: null, view }, newId);
    expect(added.map((e) => e.id)).not.toContain('kotak');
    const now = settle([...main, ...added], main);
    const [group] = must(added[0]).groupIds as string[];
    expect(readComponent(now, [`group:${must(group)}:`])).toMatchObject({
      kind: 'copy',
      changed: false,
    });
  });

  it('lebar induk diganti: sudut salinannya tetap di tempat', () => {
    const start = board();
    const narrow = change(change(start, 'kotak', { width: 80 }), 'teks', { x: 24 });
    expect(get(settle(narrow, start), 'kotak-s1')).toMatchObject({ x: 200, width: 80 });
    const left = change(change(start, 'kotak', { x: -20, width: 120 }), 'teks', { x: 16 });
    const now = settle(left, start);
    expect(get(now, 'kotak-s1')).toMatchObject({ x: 200, width: 120 });
    expect(get(now, 'teks-s1').x).toBe(236);
  });

  it('dua perangkat: warna di satu, tulisan di lain, dan salinan baru yang belum tahu perubahannya', () => {
    const base = board();
    const scene = (elements: SceneElement[]) => ({ elements, appState: {}, files: {} });
    const label = { text: 'Kirim', originalText: 'Kirim' };
    const phone = settle(duplicate(change(base, 'teks', label), 'g', 's3', 600), base);
    const laptop = settle(change(base, 'kotak', { backgroundColor: '#f00' }), base);
    const merged = mergeScenes(scene(base), scene(phone), scene(laptop));
    expect(merged.conflicts).toEqual([]);
    const now = settle(merged.scene.elements, phone);
    for (const id of ['', '-s1', '-s2', '-s3']) {
      expect(get(now, `kotak${id}`).backgroundColor).toBe('#f00');
      expect(get(now, `teks${id}`).text).toBe('Kirim');
    }
    expect(settle(now, now)).toEqual(now);
  });

  it.each([false, true])('perubahan acak lalu urungkan: kembali persis (susun: %s)', (layout) => {
    let seed = 7;
    const dice = (n: number) => {
      seed = (seed * 16807) % 2147483647;
      return seed % n;
    };
    const tidy = (now: SceneElement[], before: SceneElement[] | null) => {
      const synced = settle(now, before);
      return layout ? (settleLayouts(synced, stamp(), before) ?? synced) : synced;
    };
    const seen = (list: SceneElement[]) =>
      list
        .filter((e) => !e.isDeleted)
        .map((e) => [
          e.id,
          e.backgroundColor,
          ...[e.x, e.y, e.width, e.height].map((n) => Math.round(Number(n) * 10) / 10),
        ]);
    for (let run = 0; run < 25; run += 1) {
      const items = [
        ...button(),
        el('ikon', { type: 'ellipse', x: 6, y: 10, width: 20, height: 20, groupIds: ['g'] }),
      ];
      const flow = { dir: 'row', gap: 8, pad: 10 } as const;
      const first = layout ? must(setLayout(items, ['group:g:'], flow, stamp(), newId)) : items;
      const main = tidy(must(makeMain(first, 'group:g:', stamp(), newId)), first);
      let now = tidy(duplicate(duplicate(main, 'g', 's1', 200), 'g', 's2', 400), main);
      now = tidy(change(now, 'teks-s1', { originalText: 'Beda', width: 60 }), now);
      for (let step = 0; step < 6; step += 1) {
        const own = now.filter((e) => !e.isDeleted && (e.groupIds as string[]).includes('g'));
        const pick = must(own[dice(own.length)]);
        const id = newId();
        const patches = [
          { x: Number(pick.x) + dice(60) - 30, y: Number(pick.y) + dice(20) },
          { backgroundColor: `#${String(dice(999))}` },
          { width: 20 + dice(90), height: 20 + dice(30) },
          ...(own.length > 2 ? [{ isDeleted: true }] : []),
          null,
        ];
        const patch = patches[dice(patches.length)];
        const added = el(id, { type: 'diamond', x: dice(100), width: 10, groupIds: ['g'] });
        const next = patch ? change(now, pick.id, patch) : [...now, added];
        const after = tidy(next, now);
        const { x, y } = pick;
        const old = Object.fromEntries(Object.keys(patch ?? {}).map((key) => [key, pick[key]]));
        const undo = patch
          ? change(after, pick.id, { ...old, ...('isDeleted' in patch ? { x, y } : {}) })
          : change(after, id, { isDeleted: true });
        expect(seen(tidy(undo, after))).toEqual(seen(now));
        expect(seen(tidy(after, after))).toEqual(seen(after));
        now = after;
      }
    }
  });

  it('garis yang dibalik di induk ikut terbalik di tempat yang sama pada salinannya', () => {
    const line = el('garis', {
      type: 'freedraw',
      x: 10,
      width: 60,
      height: 20,
      points: [
        [0, 0],
        [60, 20],
      ],
      groupIds: ['g'],
    });
    const main = settle(
      must(makeMain([el('kotak', { groupIds: ['g'] }), line], 'group:g:', stamp(), newId)),
      null,
    );
    const board = settle(duplicate(main, 'g', 'k', 300), main);
    const points = [
      [0, 0],
      [-60, 20],
    ];
    const next = settle(change(board, 'garis', { x: 70, points }), board);
    expect(get(next, 'garis-k')).toMatchObject({ x: 370, points });
    expect(get(next, 'kotak-k').x).toBe(300);
    // Hanya garisnya yang dipilih sebagai komponen: tempatnya juga tidak bergeser.
    const alone = settle(
      must(
        makeMain([{ ...line, groupIds: [], customData: { lbPath: {} } }], 'garis', stamp(), newId),
      ),
      null,
    );
    const pair = settle([...alone, { ...must(alone[0]), id: 'salinan', x: 210 }], alone);
    expect(get(settle(change(pair, 'garis', { x: 70, points }), pair), 'salinan')).toMatchObject({
      x: 270,
      points,
    });
  });
});

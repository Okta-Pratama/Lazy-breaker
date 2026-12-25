import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import {
  alignSelection,
  distributeSelection,
  fitTexts,
  inspect,
  moveSelection,
  parseColor,
  resizeSelection,
  rotateSelection,
  styleSelection,
  textsToMeasure,
  toggleProjectColor,
} from './inspect';

const el = (id: string, extra: Record<string, unknown> = {}): SceneElement => ({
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
  strokeColor: '#1e1e1e',
  backgroundColor: 'transparent',
  strokeWidth: 2,
  strokeStyle: 'solid',
  roundness: null,
  locked: false,
  groupIds: [],
  frameId: null,
  ...extra,
});
const stamp = { nonce: 7, now: 1000 };
const one = (elements: readonly SceneElement[] | null, id: string) =>
  elements?.find((e) => e.id === id) as SceneElement;
const at = (elements: readonly SceneElement[] | null, id: string) => {
  const { x, y, width, height } = one(elements, id);
  return [x, y, width, height];
};

/** Bingkai di (1000, 100): tombol berlabel (teks terikat) dan kartu berupa kelompok. */
const board = () => [
  el('btn', {
    frameId: 'F',
    x: 1024,
    y: 300,
    width: 200,
    height: 48,
    backgroundColor: '#1e1e1e',
    roundness: { type: 3, value: 10 },
    boundElements: [{ id: 'btnText', type: 'text' }],
  }),
  el('btnText', {
    type: 'text',
    frameId: 'F',
    containerId: 'btn',
    text: 'Masuk',
    originalText: 'Masuk',
    x: 1104,
    y: 314,
    width: 40,
    height: 20,
    strokeColor: '#ffffff',
    fontSize: 16,
    fontFamily: 6,
    textAlign: 'center',
    verticalAlign: 'middle',
  }),
  el('card', { frameId: 'F', groupIds: ['g'], x: 1024, y: 400, width: 200, height: 100 }),
  el('title', {
    type: 'text',
    frameId: 'F',
    groupIds: ['g'],
    text: 'Judul',
    x: 1044,
    y: 418,
    width: 50,
    height: 20,
    fontSize: 20,
    textAlign: 'left',
    verticalAlign: 'top',
  }),
  el('bar', {
    frameId: 'F',
    groupIds: ['g'],
    x: 1044,
    y: 460,
    width: 120,
    height: 8,
    backgroundColor: '#ced4da',
    strokeColor: 'transparent',
  }),
  el('F', { type: 'frame', name: 'HP', x: 1000, y: 100, width: 390, height: 844 }),
];
const CARD = 'group:g:F';

describe('inspect', () => {
  it('posisi dihitung dari bingkainya, dan warna isi, garis, serta teks dibaca terpisah', () => {
    const got = inspect(board(), ['btn']);
    expect(got).toMatchObject({
      count: 1,
      frameId: 'F',
      box: { x: 24, y: 200, width: 200, height: 48 },
      angle: 0,
      radius: 10,
      sizable: { width: true, height: true },
      style: {
        fill: '#1e1e1e',
        stroke: '#1e1e1e',
        textColor: '#ffffff',
        fontSize: 16,
        opacity: 100,
      },
    });
  });

  it('kelompok: warna kotak terbesarnya, bukan hiasan di dalamnya', () => {
    expect(inspect(board(), [CARD])).toMatchObject({
      box: { x: 24, y: 300, width: 200, height: 100 },
      style: { fill: 'transparent', stroke: '#1e1e1e', fontSize: 20 },
    });
  });

  it('beberapa benda: nilai yang berbeda disebut campuran', () => {
    const got = inspect(board(), ['btn', CARD]);
    expect(got).toMatchObject({
      count: 2,
      box: { x: 24, y: 200, width: 200, height: 200 },
      radius: 'mixed',
      style: { fill: 'mixed', stroke: '#1e1e1e', strokeWidth: 2, fontSize: 'mixed' },
    });
  });

  it('bingkai dan benda di luar bingkai memakai koordinat papan; bingkai tidak punya isi', () => {
    expect(inspect(board(), ['F'])).toMatchObject({
      frameId: null,
      box: { x: 1000, y: 100, width: 390, height: 844 },
      angle: null,
      radius: null,
      style: { fill: 'transparent', stroke: null, textColor: null },
    });
  });

  it('sudut yang tampil adalah yang benar-benar digambar: paling besar seperempat sisi terpendek', () => {
    const wide = [
      el('a', { roundness: { type: 3, value: 40 } }),
      el('b', { roundness: { type: 3 } }),
    ];
    expect(inspect(wide, ['a'])?.radius).toBe(10);
    expect(
      inspect([el('c', { width: 400, height: 400, roundness: { type: 3 } })], ['c'])?.radius,
    ).toBe(32);
  });

  it('tanpa pilihan: null', () => {
    expect(inspect(board(), [])).toBeNull();
    expect(inspect(board(), ['hilang'])).toBeNull();
  });
});

describe('moveSelection', () => {
  it('memindah semua isinya, dihitung dari bingkai, dan hanya itu yang naik versi', () => {
    const next = moveSelection(board(), ['btn'], { x: 50 }, stamp);
    expect(at(next, 'btn')).toEqual([1050, 300, 200, 48]);
    expect(at(next, 'btnText')).toEqual([1130, 314, 40, 20]);
    expect(one(next, 'btn')).toMatchObject({ version: 2, versionNonce: 7, updated: 1000 });
    expect(one(next, 'card').version).toBe(1);
    expect(moveSelection(board(), ['btn'], { x: 24, y: 200 }, stamp)).toBeNull();
  });

  it('bingkai membawa isinya', () => {
    const next = moveSelection(board(), ['F'], { x: 0, y: 0 }, stamp);
    expect(at(next, 'F').slice(0, 2)).toEqual([0, 0]);
    expect(at(next, 'title').slice(0, 2)).toEqual([44, 318]);
  });

  it('panah yang menempel ikut ujungnya, ujung lain tetap', () => {
    const arrow = el('arr', {
      type: 'arrow',
      x: 100,
      y: 20,
      width: 100,
      height: 0,
      points: [
        [0, 0],
        [100, 0],
      ],
      startBinding: { elementId: 'a', focus: 0, gap: 0 },
      endBinding: { elementId: 'b', focus: 0, gap: 0 },
    });
    const scene = [el('a'), el('b', { x: 200 }), arrow];
    const next = moveSelection(scene, ['a'], { x: -50, y: 30 }, stamp);
    expect(one(next, 'arr')).toMatchObject({
      x: 50,
      y: 50,
      points: [
        [0, 0],
        [150, -30],
      ],
      width: 150,
      height: 30,
      version: 2,
    });
  });

  it('panah siku tetap siku', () => {
    const arrow = el('arr', {
      type: 'arrow',
      elbowed: true,
      x: 100,
      y: 20,
      width: 100,
      height: 80,
      points: [
        [0, 0],
        [50, 0],
        [50, 80],
        [100, 80],
      ],
      startBinding: { elementId: 'a' },
      endBinding: null,
    });
    const next = moveSelection([el('a'), arrow], ['a'], { y: 10 }, stamp);
    expect(one(next, 'arr')).toMatchObject({
      y: 30,
      points: [
        [0, 0],
        [50, 0],
        [50, 70],
        [100, 70],
      ],
    });
  });
});

describe('resizeSelection', () => {
  it('kotak berlabel: teksnya tetap di tengah dan ukuran hurufnya tetap', () => {
    const next = resizeSelection(board(), ['btn'], { width: 300, height: 60 }, stamp);
    expect(at(next, 'btn')).toEqual([1024, 300, 300, 60]);
    expect(at(next, 'btnText')).toEqual([1154, 320, 40, 20]);
    expect(one(next, 'btnText').fontSize).toBe(16);
  });

  it('kelompok: letak dan ukuran isinya ikut, teks tidak melar', () => {
    const next = resizeSelection(board(), [CARD], { width: 400 }, stamp);
    expect(at(next, 'card')).toEqual([1024, 400, 400, 100]);
    expect(at(next, 'bar')).toEqual([1064, 460, 240, 8]);
    expect(at(next, 'title')).toEqual([1064, 418, 50, 20]);
  });

  it('bingkai: isinya tidak ikut melar', () => {
    const next = resizeSelection(board(), ['F'], { width: 800 }, stamp);
    expect(at(next, 'F')).toEqual([1000, 100, 800, 844]);
    expect(one(next, 'card').version).toBe(1);
  });

  it('garis: titiknya ikut; gambar: perbandingannya dijaga', () => {
    const line = el('l', {
      type: 'line',
      width: 100,
      height: 40,
      points: [
        [0, 40],
        [100, 0],
      ],
    });
    expect(one(resizeSelection([line], ['l'], { width: 50 }, stamp), 'l')).toMatchObject({
      width: 50,
      points: [
        [0, 40],
        [50, 0],
      ],
    });
    const image = el('i', { type: 'image', width: 100, height: 40 });
    expect(at(resizeSelection([image], ['i'], { width: 200 }, stamp), 'i')).toEqual([
      0, 0, 200, 80,
    ]);
  });

  it('teks: lebarnya jadi batas baris, tingginya mengikuti isi', () => {
    const text = el('t', { type: 'text', text: 'panjang sekali', autoResize: true });
    expect(inspect([text], ['t'])?.sizable).toEqual({ width: true, height: false });
    expect(one(resizeSelection([text], ['t'], { width: 60 }, stamp), 't')).toMatchObject({
      width: 60,
      autoResize: false,
    });
    expect(resizeSelection([text], ['t'], { height: 90 }, stamp)).toBeNull();
  });

  it('benda miring: pojok kiri atasnya tidak bergeser', () => {
    const next = resizeSelection([el('a', { angle: Math.PI / 2 })], ['a'], { width: 200 }, stamp);
    // Diputar 90 derajat, pojok kiri atas berada di kanan atas: (70, -30).
    expect(at(next, 'a')).toEqual([-50, 50, 200, 40]);
  });

  it('paling kecil 1', () => {
    expect(at(resizeSelection([el('a')], ['a'], { width: -5 }, stamp), 'a')).toEqual([0, 0, 1, 40]);
  });
});

describe('rotateSelection', () => {
  it('satu benda dan teksnya berputar di tempat', () => {
    const next = rotateSelection(board(), ['btn'], 90, stamp);
    expect(one(next, 'btn')).toMatchObject({ x: 1024, y: 300, angle: Math.PI / 2 });
    expect(one(next, 'btnText')).toMatchObject({ x: 1104, y: 314, angle: Math.PI / 2 });
    expect(inspect(next ?? [], ['btn'])?.angle).toBe(90);
  });

  it('kelompok berputar mengelilingi tengahnya', () => {
    const next = rotateSelection(
      [el('a', { groupIds: ['g'] }), el('b', { groupIds: ['g'], x: 200 })],
      ['group:g:'],
      180,
      stamp,
    );
    expect(at(next, 'a')).toEqual([200, 0, 100, 40]);
    expect(at(next, 'b')).toEqual([0, 0, 100, 40]);
  });

  it('bingkai tidak bisa diputar; -90 sama dengan 270', () => {
    expect(rotateSelection(board(), ['F'], 90, stamp)).toBeNull();
    const next = rotateSelection([el('a')], ['a'], -90, stamp);
    expect(inspect(next ?? [], ['a'])?.angle).toBe(270);
  });
});

describe('alignSelection', () => {
  it('satu benda diratakan ke bingkainya', () => {
    expect(at(alignSelection(board(), ['btn'], 'center', stamp), 'btn')[0]).toBe(1095);
    expect(at(alignSelection(board(), ['btn'], 'bottom', stamp), 'btn')[1]).toBe(896);
    expect(alignSelection([el('a')], ['a'], 'left', stamp)).toBeNull();
  });

  it('beberapa benda diratakan satu sama lain, kelompok sebagai satu benda', () => {
    const scene = [...board(), el('x', { x: 1100, y: 600, frameId: 'F' })];
    const next = alignSelection(scene, ['x', CARD], 'right', stamp);
    expect(at(next, 'x')[0]).toBe(1124);
    expect(one(next, 'card').version).toBe(1);
  });
});

describe('distributeSelection', () => {
  it('jaraknya sama; yang di tepi tidak bergeser', () => {
    const scene = [el('a'), el('b', { y: 50 }), el('c', { y: 200, height: 20 })];
    const next = distributeSelection(scene, ['c', 'a', 'b'], 'vertical', stamp);
    expect(['a', 'b', 'c'].map((id) => at(next, id)[1])).toEqual([0, 100, 200]);
    expect(distributeSelection(scene, ['a', 'b'], 'vertical', stamp)).toBeNull();
  });
});

describe('styleSelection', () => {
  it('isi mengubah kotaknya saja, warna teks mengubah teksnya saja', () => {
    const next = styleSelection(board(), [CARD], { fill: '#e3f0fa', textColor: '#2a6aa3' }, stamp);
    expect(one(next, 'card').backgroundColor).toBe('#e3f0fa');
    expect(one(next, 'bar').backgroundColor).toBe('#ced4da');
    expect(one(next, 'title').strokeColor).toBe('#2a6aa3');
    expect(one(next, 'card').strokeColor).toBe('#1e1e1e');
  });

  it('sudut 0 = siku; huruf baru menghitung ulang tinggi barisnya', () => {
    expect(one(styleSelection(board(), ['btn'], { radius: 0 }, stamp), 'btn').roundness).toBeNull();
    expect(one(styleSelection(board(), ['btn'], { radius: 6 }, stamp), 'btn').roundness).toEqual({
      type: 3,
      value: 6,
    });
    const next = styleSelection(board(), [CARD], { fontFamily: 5 }, stamp);
    expect(one(next, 'title')).toMatchObject({ fontFamily: 5, lineHeight: undefined });
  });

  it('nilai yang sama tidak dicatat sebagai perubahan', () => {
    expect(styleSelection(board(), ['btn'], { strokeWidth: 2 }, stamp)).toBeNull();
  });

  it('isi yang sedang disembunyikan tetap tersembunyi', () => {
    const hidden = el('a', {
      opacity: 0,
      locked: true,
      groupIds: ['g'],
      customData: { lbHidden: { by: 'a', opacity: 100, locked: false } },
    });
    const scene = [hidden, el('b', { groupIds: ['g'] })];
    const next = styleSelection(scene, ['group:g:'], { opacity: 50 }, stamp);
    expect(one(next, 'a')).toMatchObject({ opacity: 0, customData: { lbHidden: { opacity: 50 } } });
    expect(one(next, 'b').opacity).toBe(50);
  });
});

describe('efek', () => {
  const gradient = { to: '#2a6aa3', angle: 90 };
  const shadow = { x: 0, y: 4, blur: 8, color: '#000000', opacity: 20 };

  it('gradasi dan bayangan mengenai kotak utamanya, dan terbaca lagi', () => {
    const next = styleSelection(board(), [CARD], { fill: '#e3f0fa', gradient, shadow }, stamp);
    expect(one(next, 'card')).toMatchObject({
      backgroundColor: '#e3f0fa01',
      customData: { lbFx: { gradient, shadow } },
    });
    expect(one(next, 'bar').customData).toBeUndefined();
    expect(inspect(next ?? [], [CARD])).toMatchObject({
      gradient,
      shadow,
      style: { fill: '#e3f0fa', stroke: '#1e1e1e' },
    });
    expect(inspect(board(), [CARD])).toMatchObject({ gradient: 'none', shadow: 'none' });
  });

  it('tanpa isi berarti tanpa gradasi; melepas semua efek mengembalikan bentuk biasa', () => {
    const styled = styleSelection(board(), ['btn'], { gradient }, stamp) ?? [];
    const none = styleSelection(styled, ['btn'], { fill: 'transparent' }, stamp);
    expect(one(none, 'btn')).toMatchObject({ backgroundColor: 'transparent' });
    expect(one(none, 'btn').customData).toBeUndefined();
    const plain = styleSelection(styled, ['btn'], { gradient: null }, stamp);
    expect(one(plain, 'btn').backgroundColor).toBe('#1e1e1e');
  });

  it('sudut di atas seperempat sisi digambar sendiri, jadi tombol bisa berbentuk pil', () => {
    const pill = styleSelection(board(), ['btn'], { radius: 24 }, stamp) ?? [];
    expect(one(pill, 'btn')).toMatchObject({ strokeColor: '#1e1e1e01' });
    expect(inspect(pill, ['btn'])).toMatchObject({ radius: 24, corners: [24, 24, 24, 24] });
    const small = styleSelection(pill, ['btn'], { radius: 8 }, stamp);
    expect(one(small, 'btn')).toMatchObject({ strokeColor: '#1e1e1e', roundness: { value: 8 } });
    expect(one(small, 'btn').customData).toBeUndefined();
  });

  it('sudut per pojok', () => {
    const next = styleSelection(board(), ['btn'], { corners: [24, 24, 0, 0] }, stamp) ?? [];
    expect(inspect(next, ['btn'])).toMatchObject({ radius: 'mixed', corners: [24, 24, 0, 0] });
  });

  it('bingkai punya latar, tetapi tidak punya garis atau bayangan', () => {
    const next = styleSelection(board(), ['F'], { fill: '#f1f3f5', shadow }, stamp) ?? [];
    expect(one(next, 'F').customData).toEqual({ lbFx: { fill: '#f1f3f5' } });
    expect(inspect(next, ['F'])).toMatchObject({
      gradient: 'none',
      shadow: null,
      style: { fill: '#f1f3f5', stroke: null },
    });
    const clear = styleSelection(next, ['F'], { fill: 'transparent' }, stamp);
    expect(one(clear, 'F').customData).toBeUndefined();
  });
});

describe('teks yang harus diukur ulang', () => {
  it('hanya yang hurufnya atau lebar wadahnya berubah', () => {
    const before = board();
    const wider = resizeSelection(before, ['btn'], { width: 120 }, stamp) ?? [];
    expect(textsToMeasure(before, wider)).toEqual(['btnText']);
    const moved = moveSelection(before, ['btn'], { x: 0 }, stamp) ?? [];
    expect(textsToMeasure(before, moved)).toEqual([]);
    const bigger = styleSelection(before, [CARD], { fontSize: 28 }, stamp) ?? [];
    expect(textsToMeasure(before, bigger)).toEqual(['title']);
  });

  it('wadahnya bertambah tinggi bila teksnya tidak muat', () => {
    const measured = { text: 'Ma\nsuk', width: 30, height: 60, lineHeight: 1.25 };
    const next = fitTexts(board(), new Map([['btnText', measured]]), stamp);
    expect(at(next, 'btn')).toEqual([1024, 300, 200, 70]);
    expect(at(next, 'btnText')).toEqual([1109, 305, 30, 60]);
    expect(one(next, 'btnText')).toMatchObject({ text: 'Ma\nsuk', lineHeight: 1.25 });
  });

  it('teks bebas rata kanan tetap menempel di kanan', () => {
    const text = el('t', { type: 'text', text: 'Menu', textAlign: 'right', width: 40, height: 20 });
    const measured = { text: 'Menu', width: 60, height: 30, lineHeight: 1.25 };
    expect(at(fitTexts([text], new Map([['t', measured]]), stamp), 't')).toEqual([-20, 0, 60, 30]);
  });
});

describe('warna', () => {
  it('parseColor menerima kode dengan atau tanpa pagar', () => {
    expect(parseColor(' 2A6AA3 ')).toBe('#2a6aa3');
    expect(parseColor('#abc')).toBe('#aabbcc');
    expect(parseColor('biru')).toBeNull();
  });

  it('warna proyek ditambah atau dilepas, tanpa kembar', () => {
    expect(toggleProjectColor(['#ffffff'], '#2A6AA3')).toEqual(['#ffffff', '#2a6aa3']);
    expect(toggleProjectColor(['#ffffff', '#2a6aa3'], '#2a6aa3')).toEqual(['#ffffff']);
    const full = Array.from({ length: 24 }, (_, i) => `#0000${String(i + 10)}`);
    expect(toggleProjectColor(full, '#ffffff')).toEqual(full);
  });
});

import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import { effectImage, realColor, syncEffects } from './effects';
import { inspect, resizeSelection, styleSelection } from './inspect';
import { readLayers } from './layers';
import {
  bendNode,
  insertNode,
  isSmooth,
  moveHandle,
  moveNode,
  nearestSpot,
  removeNode,
} from './path-edit';
import { combineShapes, createPath, readShapes, setPath, shapePath } from './shapes';
import { flatten, isVector, pathData, readPath, type PathLoop, type Point } from './vector';

const el = (id: string, patch: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 100,
  height: 60,
  angle: 0,
  strokeColor: '#1e1e1e',
  backgroundColor: '#ffc9c9',
  strokeWidth: 2,
  strokeStyle: 'solid',
  opacity: 100,
  roundness: null,
  groupIds: [],
  frameId: null,
  boundElements: [],
  ...patch,
});
const stamp = { nonce: 7, now: 9 };
let made = 0;
const newId = () => `baru-${String((made += 1))}`;
const must = <T>(value: T | null | undefined): T => {
  if (value === null || value === undefined) throw new Error('kosong');
  return value;
};
const get = (elements: readonly SceneElement[], id: string) =>
  must(elements.find((e) => e.id === id));
const corners = (loops: readonly PathLoop[]) =>
  loops.map((l) => l.nodes.map((n) => [Math.round(n.x * 10) / 10, Math.round(n.y * 10) / 10]));
const style = {
  stroke: '#1e1e1e',
  fill: '#a5d8ff',
  strokeWidth: 2,
  strokeStyle: 'solid',
  opacity: 100,
};
const straight = (...points: [number, number][]): PathLoop => ({
  closed: true,
  nodes: points.map(([x, y]) => ({ x, y, in: null, out: null })),
});
const pen = (loops: PathLoop[], patch: Record<string, unknown> = {}) => ({
  ...createPath(loops, style, null, () => 'pena'),
  ...patch,
});
const triangle = straight([10, 10], [110, 10], [60, 90]);

describe('bentuk pena', () => {
  it('membaca bentuk biasa sebagai titik dan kurva, sesudah diputar', () => {
    expect(corners(must(shapePath(el('a'))))).toEqual([
      [
        [0, 0],
        [100, 0],
        [100, 60],
        [0, 60],
      ],
    ]);
    const turned = must(shapePath(el('a', { angle: Math.PI / 2 })));
    expect(corners(turned)[0]?.[0]).toEqual([80, -20]);
    const oval = must(shapePath(el('a', { type: 'ellipse', width: 80, height: 80 })));
    for (const p of flatten(must(oval[0])))
      expect(Math.hypot(p.x - 40, p.y - 40)).toBeCloseTo(40, 0);
    expect(must(shapePath(el('a', { roundness: { type: 3 } })))[0]?.nodes).toHaveLength(8);
    expect(must(shapePath(el('a', { type: 'diamond' })))[0]?.nodes).toHaveLength(4);
    expect(shapePath(el('a', { type: 'text' }))).toBeNull();
  });

  it('garis lurus hanya dihitung bentuk bila ujungnya bertemu', () => {
    const line = (points: number[][]) => shapePath(el('a', { type: 'line', points }));
    const ring = [
      [0, 0],
      [50, 0],
      [50, 40],
      [0, 0],
    ];
    expect(corners(must(line(ring)))[0]).toHaveLength(3);
    expect(line(ring.slice(0, 3))).toBeNull();
  });

  it('bentuk baru: letaknya di pojok kiri atas, dan digambar sebagai SVG', () => {
    const e = pen([triangle]);
    expect(e).toMatchObject({ type: 'freedraw', x: 10, y: 10, width: 100, height: 80 });
    expect(isVector(e)).toBe(true);
    expect(corners(must(shapePath(e)))).toEqual(corners([triangle]));
    // Bendanya sendiri nyaris tak terlihat; yang tampak gambar SVG di bawahnya.
    expect(e.strokeColor).toBe('#1e1e1e01');
    expect(realColor(e.backgroundColor)).toBe('#a5d8ff');
    const svg = must(effectImage(e)).svg;
    expect(svg).toContain('d="M0 0L100 0L50 80L0 0Z"');
    expect(svg).toContain('fill="#a5d8ff"');
    expect(svg).toContain('stroke="#1e1e1e"');
    expect(readLayers([e])[0]?.type).toBe('vector');
  });

  it('garis terbuka tidak diisi, dan garis mendatar tetap terlihat', () => {
    const line = pen([{ ...straight([0, 0], [100, 0]), closed: false }]);
    expect(line).toMatchObject({ width: 100, height: 0 });
    const image = must(effectImage(line));
    expect(image.svg).not.toContain('fill="#a5d8ff"');
    expect(image.margin).toBeGreaterThan(0);
  });

  it('ukuran yang diubah atau dibalik Excalidraw terbaca dari titiknya', () => {
    const e = pen([triangle]);
    const points = (e.points as number[][]).map(([x = 0, y = 0]) => [200 - x * 2, y / 2]);
    const flipped = { ...e, points, width: 200, height: 40 };
    expect(corners(must(shapePath(flipped)))[0]).toEqual([
      [210, 10],
      [10, 10],
      [110, 50],
    ]);
    const wide = must(resizeSelection([e], ['pena'], { width: 200 }, stamp));
    expect(corners(must(shapePath(must(wide[0]))))[0]?.[1]).toEqual([210, 10]);
    // Titiknya diubah aplikasi lain: garis kasarnya tetap digambar.
    const broken = { ...e, points: (e.points as number[][]).slice(1) };
    expect(readPath(broken)).toBeNull();
    expect(must(effectImage(broken)).svg).toContain('d="M100 0L');
  });

  it('dibalik Excalidraw: titiknya di kiri `x`, gambarnya tetap di tempat bendanya', () => {
    const e = pen([triangle]);
    const points = (e.points as number[][]).map(([x = 0, y = 0]) => [-x, y]);
    const flipped = { ...e, x: 110, points };
    const [image] = must(
      syncEffects([flipped], stamp, { ready: () => true, moving: false }).elements,
    );
    const { margin, svg } = must(effectImage(flipped));
    expect(image).toMatchObject({ x: 10 - margin, y: 10 - margin, width: 100 + margin * 2 });
    expect(svg).toContain('d="M100 0L0 0L50 80L100 0Z"');
    expect(corners(must(shapePath(flipped)))[0]).toEqual([
      [110, 10],
      [10, 10],
      [60, 90],
    ]);
  });

  it('diatur dari panel Gaya: warna, putus-putus, gradasi, dan bayangan', () => {
    const e = pen([triangle]);
    const look = must(inspect([e], ['pena'])).style;
    expect(look).toMatchObject({ fill: '#a5d8ff', strokeStyle: 'solid', fillStyle: null });
    const patch = {
      stroke: '#ff0000',
      strokeStyle: 'dashed',
      gradient: { to: '#000000', angle: 90 },
      shadow: { x: 0, y: 4, blur: 8, color: '#000000', opacity: 20 },
    };
    const next = must(styleSelection([e], ['pena'], patch, stamp));
    expect(get(next, 'pena').strokeColor).toBe('#ff000001');
    const svg = must(effectImage(get(next, 'pena'))).svg;
    for (const part of ['stroke="#ff0000"', 'stroke-dasharray', 'linearGradient', 'feGaussianBlur'])
      expect(svg).toContain(part);
  });
});

describe('ubah titik', () => {
  it('kotak menjadi bentuk pena; tulisannya tetap ikut sebagai satu kelompok', () => {
    const board = [
      el('kotak', {
        boundElements: [{ id: 'teks', type: 'text' }],
        customData: { lbName: 'Kartu' },
      }),
      el('teks', { type: 'text', containerId: 'kotak', text: 'Hai' }),
      el('panah', { type: 'arrow', endBinding: { elementId: 'kotak' } }),
    ];
    const loops = moveNode(
      must(shapePath(must(board[0]))),
      { loop: 0, node: 0 },
      { x: -20, y: -10 },
    );
    const now = must(setPath(board, 'kotak', loops, stamp, newId));
    expect(get(now, 'kotak')).toMatchObject({ type: 'freedraw', x: -20, y: -10, width: 120 });
    expect(get(now, 'kotak').customData).toMatchObject({ lbName: 'Kartu' });
    expect(get(now, 'teks').containerId).toBeNull();
    expect(get(now, 'teks').groupIds).toEqual(get(now, 'kotak').groupIds);
    expect(get(now, 'panah').endBinding).toBeNull();
  });

  it('titik baru di garisnya tidak mengubah bentuknya, dan bisa dibuang lagi', () => {
    const oval = must(shapePath(el('a', { type: 'ellipse', width: 80, height: 80 })));
    const spot = must(nearestSpot(oval, { x: 75, y: 72 }));
    expect(spot.distance).toBeLessThan(11);
    const { loops, at } = insertNode(oval, spot);
    expect(loops[0]?.nodes).toHaveLength(5);
    expect(isSmooth(must(loops[at.loop]?.nodes[at.node]))).toBe(true);
    for (const p of flatten(must(loops[0])))
      expect(Math.hypot(p.x - 40, p.y - 40)).toBeCloseTo(40, 0);
    expect(must(removeNode(loops, at))[0]?.nodes).toHaveLength(4);
    expect(
      removeNode([{ ...straight([0, 0], [9, 9]), closed: false }], { loop: 0, node: 0 }),
    ).toBeNull();
  });

  it('lurus menjadi lengkung dan kembali; pegangan seberangnya ikut berputar', () => {
    const at = { loop: 0, node: 1 };
    const curved = bendNode([triangle], at);
    const n = must(curved[0]?.nodes[1]);
    expect(isSmooth(n)).toBe(true);
    expect(corners(bendNode(curved, at))).toEqual(corners([triangle]));
    expect(pathData(bendNode(curved, at))).toBe(pathData([triangle]));
    const turned = must(moveHandle(curved, at, 'out', { x: n.x + 30, y: n.y })[0]?.nodes[1]);
    expect(turned.out).toEqual({ x: 30, y: 0 });
    expect(must(turned.in).x).toBeLessThan(0);
    expect(must(turned.in).y).toBeCloseTo(0);
    const free = must(moveHandle(curved, at, 'out', { x: n.x + 30, y: n.y }, true)[0]?.nodes[1]);
    expect(free.in).toEqual(n.in);
  });
});

describe('gabung bentuk di papan', () => {
  const board = (): SceneElement[] => [
    el('a', { groupIds: ['g'], boundElements: [{ id: 't', type: 'text' }] }),
    el('t', { type: 'text', containerId: 'a', groupIds: ['g'], text: 'Hai' }),
    el('lain', { x: 500 }),
    el('b', { x: 50, y: 30, backgroundColor: '#ffffff' }),
    el('panah', { type: 'arrow', x: 300, startBinding: { elementId: 'b' } }),
  ];
  const at = (p: Point, loops: readonly PathLoop[]) =>
    corners(loops)
      .flat()
      .some(([x, y]) => x === p.x && y === p.y);

  it('menjadi satu benda bergaya bentuk terbelakang, di tumpukan teratas', () => {
    const ids = ['a', 'b'];
    expect(readShapes(board(), ids)).toEqual({ path: null, combine: true });
    const now = must(combineShapes(board(), ids, 'union', stamp));
    const alive = now.filter((e) => !e.isDeleted).map((e) => e.id);
    expect(alive).toEqual(['t', 'lain', 'a', 'panah']);
    expect(realColor(get(now, 'a').backgroundColor)).toBe('#ffc9c9');
    expect(get(now, 't').containerId).toBeNull();
    expect(get(now, 'panah').startBinding).toBeNull();
    const loops = must(shapePath(get(now, 'a')));
    expect(loops[0]?.nodes).toHaveLength(8);
    expect(at({ x: 150, y: 90 }, loops)).toBe(true);
  });

  it('potong menyisakan yang terbelakang; tanpa sisa = tidak ada yang berubah', () => {
    const now = must(combineShapes(board(), ['b', 'a'], 'subtract', stamp));
    expect(at({ x: 150, y: 90 }, must(shapePath(get(now, 'a'))))).toBe(false);
    expect(combineShapes(board(), ['a', 'lain'], 'intersect', stamp)).toBeNull();
  });

  it('isi kelompok dihitung satu bentuk; teks dan garis tidak bisa digabung', () => {
    const kit = [
      el('k1', { groupIds: ['g'] }),
      el('k2', { x: 80, groupIds: ['g'] }),
      el('b', { x: 40, y: 20, width: 80, height: 20 }),
      el('teks', { type: 'text' }),
    ];
    const now = must(combineShapes(kit, ['group:g:', 'b'], 'subtract', stamp));
    expect(get(now, 'k1').groupIds).toEqual([]);
    expect(shapePath(get(now, 'k1'))).toHaveLength(2);
    expect(readShapes(kit, ['b', 'teks'])).toBeNull();
    expect(readShapes(kit, ['teks'])).toBeNull();
    expect(readShapes(kit, ['b'])).toEqual({ path: 'b', combine: false });
  });
});

import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import {
  createDesignComponent,
  createDesignFrame,
  DESIGN_COMPONENTS,
  frameForDesign,
  type DesignLabels,
} from './design';

const labels: DesignLabels = {
  button: 'Tombol',
  input: 'Nama',
  placeholder: 'Tulis di sini',
  card: 'Judul kartu',
  topbar: 'Judul',
  menu: 'Menu',
};
const view = { x: 0, y: 0, width: 1000, height: 800 };
const ids = () => {
  let n = 0;
  return () => `id-${String((n += 1))}`;
};
const el = (patch: Partial<SceneElement> & { id: string }): SceneElement => ({
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 100,
  height: 100,
  ...patch,
});
const phone = el({ id: 'hp', type: 'frame', x: 100, y: 50, width: 390, height: 844 });
const bounds = (parts: { x: number; y: number; width?: number; height?: number }[]) => ({
  left: Math.min(...parts.map((p) => p.x)),
  top: Math.min(...parts.map((p) => p.y)),
  right: Math.max(...parts.map((p) => p.x + (p.width ?? 0))),
  bottom: Math.max(...parts.map((p) => p.y + (p.height ?? 0))),
});

describe('createDesignFrame', () => {
  it('bingkai pertama di tengah layar dengan ukuran perangkat', () => {
    const frame = createDesignFrame('phone', 'HP', [], view, ids());
    expect(frame).toMatchObject({ type: 'frame', width: 390, height: 844, name: 'HP', x: 305 });
  });

  it('berikutnya di kanan bingkai lain, rata atas, dengan nama yang belum dipakai', () => {
    const named = { ...phone, name: 'HP' };
    const frame = createDesignFrame('phone', 'HP', [named], view, ids());
    expect(frame).toMatchObject({ x: 570, y: 50, name: 'HP 2' });
    const third = createDesignFrame('laptop', 'HP', [named, el({ ...frame })], view, ids());
    expect(third).toMatchObject({ name: 'HP 3', width: 1366, height: 768 });
  });

  it('tidak menimpa coretan yang sudah ada', () => {
    const frame = createDesignFrame(
      'phone',
      'HP',
      [el({ id: 'a', x: 400, width: 300 })],
      view,
      ids(),
    );
    expect(frame.x).toBe(780);
  });

  it('dilepas di titik tertentu: titiknya jadi tengah atas bingkai', () => {
    const frame = createDesignFrame('phone', 'HP', [phone], view, ids(), { x: 1000, y: 20 });
    expect(frame).toMatchObject({ x: 805, y: 20 });
  });
});

describe('frameForDesign', () => {
  it('bingkai terpilih, atau bingkai dari bagian yang terpilih', () => {
    const child = el({ id: 'c', frameId: 'hp' });
    expect(frameForDesign([phone, child], ['hp'], view)?.id).toBe('hp');
    expect(frameForDesign([phone, child], ['c'], view)?.id).toBe('hp');
  });

  it('tanpa pilihan: bingkai di tengah layar, selain itu kanvas bebas', () => {
    expect(frameForDesign([{ ...phone, x: 300 }], [], view)?.id).toBe('hp');
    expect(frameForDesign([phone], [], { ...view, x: 5000 })).toBeNull();
    expect(frameForDesign([{ ...phone, x: 300, isDeleted: true }], [], view)).toBeNull();
  });
});

describe('createDesignComponent', () => {
  it.each(DESIGN_COMPONENTS)('%s: satu kelompok, rapi, dan muat di bingkai HP', (kind) => {
    const parts = createDesignComponent(kind, labels, [phone], { frame: phone, view }, ids());
    expect(new Set(parts.map((p) => p.groupIds?.join())).size).toBe(1);
    expect(parts.every((p) => p.roughness === 0)).toBe(true);
    expect(new Set(parts.map((p) => p.id)).size).toBe(parts.length);
    const box = bounds(parts);
    expect(box.left).toBeGreaterThanOrEqual(100);
    expect(box.right).toBeLessThanOrEqual(490);
    expect(box.top).toBeGreaterThanOrEqual(50);
  });

  it('komponen berurutan tersusun ke bawah tanpa bertumpuk', () => {
    const newId = ids();
    const first = createDesignComponent('input', labels, [phone], { frame: phone, view }, newId);
    const scene = [phone, ...first.map((p) => el({ height: 25, ...p, frameId: 'hp' }))];
    const second = createDesignComponent('button', labels, scene, { frame: phone, view }, newId);
    expect(bounds(second).top).toBeGreaterThanOrEqual(bounds(first).bottom + 16);
  });

  it('menu atas selebar bingkai dan menempel di atas', () => {
    const parts = createDesignComponent('topbar', labels, [phone], { frame: phone, view }, ids());
    expect(bounds(parts)).toMatchObject({ left: 100, right: 490, bottom: 106 });
    const scene = [phone, ...parts.map((p) => el({ height: 25, ...p, frameId: 'hp' }))];
    const next = createDesignComponent('button', labels, scene, { frame: phone, view }, ids());
    expect(bounds(next).top).toBe(122);
  });

  it('di bawah gambar jaraknya sama, walau garis gunungnya naik turun', () => {
    const image = createDesignComponent('image', labels, [phone], { frame: phone, view }, ids());
    const scene = [phone, ...image.map((p) => el({ height: 25, ...p, frameId: 'hp' }))];
    const next = createDesignComponent('button', labels, scene, { frame: phone, view }, ids());
    expect(bounds(next).top).toBe(74 + 200 + 16);
  });

  it('tanpa bingkai ditaruh di tengah layar; dilepas di satu titik ditaruh di situ', () => {
    const free = bounds(createDesignComponent('button', labels, [], { frame: null, view }, ids()));
    expect((free.left + free.right) / 2).toBe(500);
    const at = { x: 295, y: 400 };
    const dropped = createDesignComponent(
      'button',
      labels,
      [phone],
      { frame: phone, view, at },
      ids(),
    );
    const box = bounds(dropped);
    expect((box.left + box.right) / 2).toBe(295);
    expect((box.top + box.bottom) / 2).toBe(400);
  });

  it('bingkai yang sudah penuh: tetap di dalam bingkai, di bagian bawah', () => {
    const full = el({ id: 'isi', x: 100, y: 50, width: 390, height: 840, frameId: 'hp' });
    const box = bounds(
      createDesignComponent('button', labels, [phone, full], { frame: phone, view }, ids()),
    );
    expect(box.bottom).toBeLessThanOrEqual(894);
  });
});

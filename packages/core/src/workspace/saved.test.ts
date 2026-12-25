import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import { makeMain, usesCopies } from './copies';
import { readLayers } from './layers';
import { packDesign, placeDesign } from './saved';

const el = (id: string, patch: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 100,
  y: 200,
  width: 50,
  height: 40,
  groupIds: [],
  frameId: null,
  boundElements: [],
  index: 'a1',
  ...patch,
});
const stamp = { nonce: 7, now: 9 };
const view = { x: 0, y: 0, width: 1000, height: 800 };
const ids = () => {
  let n = 0;
  return () => `baru-${String((n += 1))}`;
};

describe('Komponen saya', () => {
  it('menyimpan pilihan saja, dihitung dari sudut kiri atasnya, tanpa sisa ikatan', () => {
    const elements = [
      el('a', {
        groupIds: ['g'],
        frameId: 'f',
        boundElements: [
          { id: 't', type: 'text' },
          { id: 'p', type: 'arrow' },
        ],
      }),
      el('t', {
        type: 'text',
        containerId: 'a',
        groupIds: ['g'],
        x: 110,
        y: 210,
        height: 20,
        frameId: 'f',
      }),
      el('foto', { type: 'image', fileId: 'img', groupIds: ['g'], x: 160, y: 190, frameId: 'f' }),
      el('fx-a', { type: 'image', customData: { lbFxOf: 'a' }, frameId: 'f' }),
      el('p', { type: 'arrow', startBinding: { elementId: 'a' }, endBinding: null }),
      el('f', { type: 'frame', x: 0, y: 0, width: 390, height: 844, name: 'HP' }),
    ];
    const file = { id: 'img', mimeType: 'image/png', dataURL: 'data:,', created: 1 };
    const saved = packDesign(elements, ['group:g:f'], { img: file, lain: { ...file, id: 'lain' } });
    expect(saved?.elements.map((e) => e.id)).toEqual(['a', 't', 'foto']);
    expect(saved).toMatchObject({ width: 110, height: 50, files: { img: file } });
    expect(Object.keys(saved?.files ?? {})).toEqual(['img']);
    expect(saved?.elements[0]).toMatchObject({
      x: 0,
      y: 10,
      frameId: null,
      boundElements: [{ id: 't' }],
    });
    expect(saved?.elements[0]?.index).toBeNull();
    expect(packDesign(elements, [], {})).toBeNull();
    expect(packDesign(elements, ['p'], {})?.elements[0]?.startBinding).toBeNull();
  });

  it('disisipkan dengan id baru di semua tempat dan menjadi satu grup bernama', () => {
    const table = {
      lbTable: { id: 'g', row: 0 },
      lbGroupNames: { g: 'Dalam' },
      lbHidden: { by: 'group:g:', opacity: 100, locked: false },
    };
    const saved = packDesign(
      [
        el('a', { groupIds: ['g'], customData: table, boundElements: [{ id: 't' }] }),
        el('t', { type: 'text', containerId: 'a', groupIds: ['g'] }),
        el('c', { groupIds: ['g'] }),
        el('b', { x: 200 }),
      ],
      ['group:g:', 'b'],
      {},
    );
    if (!saved) throw new Error('kosong');
    const placed = placeDesign(saved, 'Kepala', [], { frame: null, view }, ids(), stamp);
    const [a, t, , b] = placed;
    expect(new Set(placed.map((e) => e.id)).size).toBe(4);
    expect(JSON.stringify(placed)).not.toMatch(/"(a|t|b|c|g)"/);
    expect(t?.containerId).toBe(a?.id);
    const [inner, outer] = a?.groupIds as string[];
    expect(b?.groupIds).toEqual([outer]);
    expect(a?.customData).toMatchObject({
      lbTable: { id: inner },
      lbHidden: { by: `group:${String(inner)}:` },
    });
    expect(readLayers(placed)).toMatchObject([{ kind: 'group', name: 'Kepala' }]);
    // Di tengah layar.
    expect(a).toMatchObject({ x: 425, y: 380 });
  });

  it('menu bawah dan dialog kembali ke tempatnya; yang terlalu lebar tetap di tengah', () => {
    const phone = el('hp', { type: 'frame', x: 0, y: 0, width: 390, height: 844, name: 'HP' });
    const other = { ...phone, id: 'lain', x: 1000 };
    const put = (patch: Record<string, unknown>) => {
      const saved = packDesign([el('a', { frameId: 'hp', ...patch }), phone], ['a'], {});
      if (!saved) throw new Error('kosong');
      const target = { frame: other, view };
      return placeDesign(saved, 'A', [other], target, ids(), stamp)[0];
    };
    expect(put({ x: 0, y: 780, width: 390, height: 64 })).toMatchObject({ x: 1000, y: 780 });
    expect(put({ x: 24, y: 322, width: 342, height: 200 })).toMatchObject({ x: 1024, y: 322 });
    expect(put({ x: 10, y: 100, width: 370, height: 50 })).toMatchObject({ x: 1010, y: 24 });
  });

  it('masuk ke bingkai di bawah isinya; yang berisi bingkai ditaruh di luar bingkai', () => {
    const phone = el('hp', { type: 'frame', x: 0, y: 0, width: 390, height: 844, name: 'HP' });
    const inside = el('isi', { frameId: 'hp', x: 24, y: 24, width: 342, height: 100 });
    const one = packDesign([el('a')], ['a'], {});
    const page = packDesign([inside, phone], ['hp'], {});
    if (!one || !page) throw new Error('kosong');
    const [card] = placeDesign(one, 'Kartu', [inside, phone], { frame: phone, view }, ids(), stamp);
    expect(card).toMatchObject({ x: 24, y: 140, frameId: 'hp', customData: { lbName: 'Kartu' } });
    const copy = placeDesign(page, 'Halaman', [], { frame: phone, view }, ids(), stamp);
    const frame = copy.find((e) => e.type === 'frame');
    expect(frame).toMatchObject({ frameId: null, name: 'HP' });
    expect(copy[0]?.frameId).toBe(frame?.id);
  });

  it('sambungan prototipe ikut bila halamannya ada, dan dilepas bila tidak', () => {
    const frame = (id: string, x: number, patch = {}) =>
      el(id, { type: 'frame', x, width: 390, height: 844, ...patch });
    const link = (to: string) => ({ customData: { lbLinks: { self: { to, move: 'instant' } } } });
    const board = [
      el('a', { frameId: 'f1', ...link('f2') }),
      frame('f1', 100, { customData: { lbStart: true } }),
      frame('f2', 600),
    ];
    const place = (ids_: string[], onto: SceneElement[]) => {
      const saved = packDesign(board, ids_, {});
      if (!saved) throw new Error('kosong');
      return placeDesign(saved, 'Alur', onto, { view, frame: null }, ids(), stamp);
    };
    const pair = place(['f1', 'f2'], []);
    const [start, next] = pair.filter((e) => e.type === 'frame');
    expect(pair[0]?.customData).toMatchObject({ lbLinks: { self: { to: next?.id } } });
    expect(start?.customData).toBeUndefined();
    expect(place(['a'], board)[0]?.customData).toMatchObject(link('f2').customData);
    expect(place(['a'], [])[0]?.customData).toEqual({ lbName: 'Alur' });
  });

  it('yang disimpan dari komponen induk tidak ikut berubah bersama induknya', () => {
    const [main] = makeMain([el('a')], 'a', stamp, () => 'k') ?? [];
    const saved = packDesign(main ? [main] : [], ['a'], {});
    if (!saved) throw new Error('kosong');
    const placed = placeDesign(saved, 'Kotak', [], { frame: null, view }, ids(), stamp);
    expect(placed).toHaveLength(1);
    expect(usesCopies(placed)).toBe(false);
  });
});

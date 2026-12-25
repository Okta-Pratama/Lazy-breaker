import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import {
  base64,
  effectFiles,
  effectImage,
  effectsOf,
  isEffect,
  realColor,
  syncEffects,
  withEffects,
} from './effects';

const el = (id: string, extra: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  version: 1,
  versionNonce: 1,
  isDeleted: false,
  x: 0,
  y: 0,
  width: 200,
  height: 100,
  angle: 0,
  opacity: 100,
  strokeColor: '#1e1e1e',
  backgroundColor: '#e3f0fa',
  strokeWidth: 2,
  strokeStyle: 'solid',
  roundness: null,
  locked: false,
  groupIds: [],
  frameId: null,
  ...extra,
});
const stamp = { nonce: 7, now: 1000 };
const gradient = { to: '#2a6aa3', angle: 180 };
const shadow = { x: 0, y: 4, blur: 8, color: '#000000', opacity: 20 };
const styled = (e: SceneElement, fx: Parameters<typeof withEffects>[1]) => ({
  ...e,
  ...withEffects(e, fx),
});
const sync = (elements: SceneElement[], ready = true, moving = false) =>
  syncEffects(elements, stamp, { ready: () => ready, moving });

describe('withEffects', () => {
  it('gradasi menggantikan isinya, warna aslinya tetap terbaca', () => {
    const e = styled(el('a'), { gradient });
    // Hampir tembus pandang, bukan "transparent": bagian dalamnya tetap bisa dipegang.
    expect(e.backgroundColor).toBe('#e3f0fa01');
    expect(realColor(e.backgroundColor)).toBe('#e3f0fa');
    expect(e.strokeColor).toBe('#1e1e1e');
    expect(effectsOf(e)).toEqual({ gradient });
  });

  it('sudut per pojok menggantikan garisnya juga; dilepas = kembali seperti semula', () => {
    const e = styled(el('a'), { corners: [40, 0, 0, 40] });
    expect(e).toMatchObject({ backgroundColor: '#e3f0fa01', strokeColor: '#1e1e1e01' });
    const back = styled(e, {});
    expect(back).toMatchObject({ backgroundColor: '#e3f0fa', strokeColor: '#1e1e1e' });
    expect(effectsOf(back)).toEqual({});
    expect(back.customData).toBeUndefined();
  });

  it('bayangan saja tidak mengubah warna; data asing di customData dipertahankan', () => {
    const e = styled(el('a', { customData: { lbName: 'Kartu' } }), { shadow });
    expect(e.backgroundColor).toBe('#e3f0fa');
    expect(e.customData).toEqual({ lbName: 'Kartu', lbFx: { shadow } });
  });

  it('setelan rusak dianggap tidak ada', () => {
    expect(effectsOf(el('a', { customData: { lbFx: { gradient: { to: 5 } } } }))).toEqual({});
  });
});

describe('effectImage', () => {
  it('ukurannya melebar sesuai bayangan, dan id berkasnya ditentukan isinya', () => {
    const plain = effectImage(styled(el('a'), { gradient }));
    const dropped = effectImage(styled(el('a'), { gradient, shadow }));
    expect(plain?.margin).toBe(0);
    // Kabur 8 menyebar 12, ditambah turun 4 dan separuh tebal garis.
    expect(dropped?.margin).toBe(17);
    expect(plain?.svg).toContain('linearGradient');
    expect(dropped?.svg).toContain('feGaussianBlur');
    expect(plain?.fileId).toMatch(/^fx-[0-9a-f]+$/);
    expect(plain?.fileId).not.toBe(dropped?.fileId);
    expect(effectImage(styled(el('b', { x: 90 }), { gradient }))?.fileId).toBe(plain?.fileId);
    expect(plain?.dataURL).toBe(`data:image/svg+xml;base64,${base64(plain?.svg ?? '')}`);
    expect(['', 'M', 'Ma', 'Man', '<svg>'].map(base64)).toEqual([
      '',
      'TQ==',
      'TWE=',
      'TWFu',
      'PHN2Zz4=',
    ]);
  });

  it('sudut yang terlalu besar diperkecil sebanding, seperti di web', () => {
    const { svg } = effectImage(styled(el('a'), { corners: [100, 100, 100, 100] })) ?? { svg: '' };
    expect(svg).toContain('A50 50');
  });

  it('tanpa efek atau tanpa ukuran: tidak ada gambar', () => {
    expect(effectImage(el('a'))).toBeNull();
    expect(effectImage(styled(el('a', { width: 0 }), { shadow }))).toBeNull();
  });

  it('bayangan kotak tanpa isi tidak terlihat di dalam kotaknya', () => {
    const e = styled(el('a', { backgroundColor: 'transparent' }), { shadow });
    expect(effectImage(e)?.svg).toContain('mask');
    expect(effectImage(styled(el('a'), { shadow }))?.svg).not.toContain('mask');
  });
});

describe('syncEffects', () => {
  const host = styled(el('a', { x: 50, y: 20, angle: 1, opacity: 60, frameId: 'F' }), { shadow });

  it('gambarnya dibuat tepat di bawah bendanya dan terkunci', () => {
    const { elements, missing } = sync([el('z'), host, el('F', { type: 'frame' })]);
    expect(missing).toEqual([]);
    expect(elements?.map((e) => e.id)).toEqual(['z', 'fx-a', 'a', 'F']);
    const fx = elements?.[1] as SceneElement;
    expect(isEffect(fx)).toBe(true);
    expect(fx).toMatchObject({
      type: 'image',
      x: 33,
      y: 3,
      width: 234,
      height: 134,
      angle: 1,
      opacity: 60,
      frameId: 'F',
      locked: true,
      groupIds: [],
      status: 'saved',
      fileId: effectImage(host)?.fileId,
    });
    expect(elements?.[2]).toBe(host);
    // Sudah sesuai: tidak ada lagi yang berubah.
    expect(sync(elements ?? []).elements).toBeNull();
  });

  it('ikut pindah, ikut urutan, dan hilang bersama bendanya', () => {
    const first = sync([host, el('z')]).elements ?? [];
    const [fx, , z] = first as [SceneElement, SceneElement, SceneElement];
    const moved = sync([fx, z, { ...host, x: 150 }]).elements ?? [];
    expect(moved.map((e) => e.id)).toEqual(['z', 'fx-a', 'a']);
    expect(moved[1]).toMatchObject({ x: 133, version: 2 });
    const gone = sync([fx, { ...host, isDeleted: true }]).elements ?? [];
    expect(gone.find((e) => e.id === 'fx-a')?.isDeleted).toBe(true);
    const back = sync([...gone.filter((e) => e.id !== 'a'), host]).elements ?? [];
    expect(back.find((e) => e.id === 'fx-a')?.isDeleted).toBe(false);
  });

  it('selama ditarik, gambar lama direntangkan; gambar baru diminta setelah selesai', () => {
    const first = sync([host]).elements ?? [];
    const old = first[0]?.fileId;
    const wide = { ...host, width: 300 };
    const dragging = syncEffects([first[0] as SceneElement, wide], stamp, {
      ready: (id) => id === old,
      moving: true,
    });
    expect(dragging.missing).toEqual([]);
    expect(dragging.elements?.[0]).toMatchObject({ width: 334, fileId: old });
    const done = syncEffects(dragging.elements ?? [], stamp, {
      ready: (id) => id === old,
      moving: false,
    });
    expect(done.elements).toBeNull();
    expect(done.missing.map((f) => f.id)).toEqual([effectImage(wide)?.fileId]);
    expect(done.missing[0]?.mimeType).toBe('image/svg+xml');
  });

  it('salinan benda mendapat gambarnya sendiri; gambar yang ikut tersalin dibuang', () => {
    const first = sync([host]).elements ?? [];
    const copy = { ...host, id: 'b', x: 400 };
    const stray = { ...(first[0] as SceneElement), id: 'acak' };
    const next = sync([...first, stray, copy]).elements ?? [];
    expect(next.filter((e) => !e.isDeleted).map((e) => e.id)).toEqual(['fx-a', 'a', 'fx-b', 'b']);
  });

  it('warna yang ditempel dari benda lain dirapikan', () => {
    const pasted = el('a', { backgroundColor: '#e3f0fa01' });
    expect(sync([pasted]).elements?.[0]).toMatchObject({ backgroundColor: '#e3f0fa', version: 2 });
    const plain = { ...styled(el('b'), { gradient }), backgroundColor: '#ffffff' };
    expect(sync([plain]).elements?.[1]).toMatchObject({ backgroundColor: '#ffffff01' });
  });

  it('latar bingkai ada di bawah semua isinya', () => {
    const frame = styled(el('F', { type: 'frame', width: 390, height: 844 }), { fill: '#f1f3f5' });
    const next = sync([el('z'), el('b', { frameId: 'F' }), frame]).elements ?? [];
    expect(next.map((e) => e.id)).toEqual(['z', 'fx-F', 'b', 'F']);
    expect(next[1]).toMatchObject({ frameId: 'F', width: 390, height: 844 });
    expect(sync([frame]).elements?.map((e) => e.id)).toEqual(['fx-F', 'F']);
  });
});

it('effectFiles: gambar efek bisa dibuat lagi dari bendanya, jadi tidak perlu diunggah', () => {
  const host = styled(el('a'), { gradient });
  const elements = sync([host]).elements ?? [];
  const image = effectImage(host);
  expect(effectFiles(elements)).toEqual({
    [image?.fileId ?? '']: {
      id: image?.fileId,
      mimeType: 'image/svg+xml',
      dataURL: image?.dataURL,
      created: 0,
    },
  });
});

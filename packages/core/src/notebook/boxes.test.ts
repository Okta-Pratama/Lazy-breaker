import { describe, expect, it } from 'vitest';
import { compareVersions, mergeBoxes, pageText, removeBox, touchBox, type PageBox } from './boxes';

const box = (id: string, v: Record<string, number>, text = id, extra = {}): PageBox => ({
  id,
  v,
  text,
  ...extra,
});
const newId = () => 'salinan';

describe('compareVersions', () => {
  it('mengenali lanjutan, ketinggalan, dan bersamaan', () => {
    expect(compareVersions({ a: 1 }, { a: 2 })).toBe('newer');
    expect(compareVersions({ a: 2, b: 1 }, { a: 2 })).toBe('older');
    expect(compareVersions({ a: 2 }, { a: 1, b: 1 })).toBe('both');
    expect(compareVersions({ a: 2 }, { a: 2 })).toBe('same');
  });
});

describe('mergeBoxes', () => {
  it('kotak berbeda diubah di dua tempat: keduanya diambil', () => {
    const server = { a: box('a', { x: 2 }, 'baru'), b: box('b', { x: 1 }) };
    const mine = { a: box('a', { x: 1 }, 'lama'), b: box('b', { x: 1, y: 1 }, 'punyaku') };
    const merged = mergeBoxes(server, mine, newId);
    expect(merged.a?.text).toBe('baru');
    expect(merged.b?.text).toBe('punyaku');
    expect(Object.keys(merged)).toHaveLength(2);
  });

  it('kotak yang sama diubah bersamaan: tulisan kedua menjadi salinan, sekali saja', () => {
    const server = { a: box('a', { x: 2 }, 'server') };
    const mine = { a: box('a', { x: 1, y: 1 }, 'punyaku') };
    const merged = mergeBoxes(server, mine, newId);
    expect(merged.a).toMatchObject({ text: 'server', v: { x: 2, y: 1 } });
    expect(merged.salinan).toMatchObject({ id: 'salinan', copyOf: 'a', text: 'punyaku' });
    expect(Object.keys(mergeBoxes(merged, mine, () => 'lagi'))).toHaveLength(2);
  });

  it('perubahan bersamaan yang isinya sama tidak membuat salinan, apa pun urutan kuncinya', () => {
    const server = { a: { id: 'a', v: { x: 2 }, doc: { p: 1, q: 2 }, text: 'sama' } };
    const mine = { a: { text: 'sama', doc: { q: 2, p: 1 }, id: 'a', v: { y: 1 } } };
    expect(Object.keys(mergeBoxes(server, mine, newId))).toEqual(['a']);
  });

  it('penghapusan berlaku, tetapi kalah dari tulisan yang terjadi bersamaan', () => {
    const a = box('a', { x: 1 });
    expect(mergeBoxes({ a }, { a: removeBox(a, 'y') }, newId).a?.deleted).toBe(true);
    const typed = touchBox({ ...a, text: 'lanjut' }, 'x');
    const removed = removeBox(a, 'y');
    expect(mergeBoxes({ a: typed }, { a: removed }, newId)).toMatchObject({
      a: { text: 'lanjut' },
    });
    const revived = mergeBoxes({ a: removed }, { a: typed }, newId);
    expect(revived.a?.text).toBe('lanjut');
    expect(revived.a?.deleted).toBeUndefined();
  });
});

describe('pageText', () => {
  it('urut dari atas tanpa kotak terhapus', () => {
    const boxes = {
      a: box('a', {}, 'bawah', { y: 50 }),
      b: box('b', {}, 'atas', { y: 5 }),
      c: { id: 'c', v: {}, deleted: true },
    };
    expect(pageText(boxes)).toBe('atas\nbawah');
  });
});

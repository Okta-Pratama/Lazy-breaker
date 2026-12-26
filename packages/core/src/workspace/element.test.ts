import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import { edited, undoBase, withCustom } from './element';

const el = (id: string, extra: Record<string, unknown> = {}): SceneElement => ({
  id,
  type: 'rectangle',
  isDeleted: false,
  version: 3,
  versionNonce: 7,
  ...extra,
});
const stamp = { nonce: 50, now: 1000 };

describe('withCustom', () => {
  it('kunci terakhir dilepas: menjadi kosong, bukan tidak ada', () => {
    expect(withCustom(el('a', { customData: { x: 1 } }), 'x', undefined)).toEqual({
      customData: {},
    });
  });
});

describe('undoBase', () => {
  const plain = el('a');
  const marked = el('b', { customData: { x: 1 } });

  it('benda yang baru pertama kali diberi data tambahan dicatat dengan data kosong dulu', () => {
    const after = [edited(plain, { customData: { x: 1 } }, stamp), marked];
    const base = undoBase([plain, marked], after, stamp);
    expect(base?.[0]).toMatchObject({ id: 'a', version: 3, customData: {} });
    // Excalidraw mengenali perubahan dari angka ini, jadi harus beda dari sebelum dan sesudahnya.
    expect([7, 50]).not.toContain(base?.[0]?.versionNonce);
    expect(base?.[1]).toBe(marked);
  });

  it('tidak perlu apa-apa bila datanya sudah ada, tidak ditambah, atau bendanya baru', () => {
    expect(undoBase([marked], [edited(marked, { customData: {} }, stamp)], stamp)).toBeNull();
    expect(undoBase([plain], [edited(plain, { x: 9 }, stamp)], stamp)).toBeNull();
    expect(undoBase([], [el('c', { customData: { x: 1 } })], stamp)).toBeNull();
  });
});

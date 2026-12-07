import { describe, expect, it } from 'vitest';
import { sceneSignature } from './scene-signature';

const el = (id: string, version = 1, nonce = 7, isDeleted = false) => ({
  id,
  type: 'rectangle',
  version,
  versionNonce: nonce,
  isDeleted,
});

describe('sceneSignature', () => {
  it('sama untuk isi yang sama walau urutannya beda', () => {
    expect(sceneSignature({ elements: [el('a'), el('b')] })).toBe(
      sceneSignature({ elements: [el('b'), el('a')] }),
    );
  });

  it('berubah saat elemen diubah, ditambah, atau dihapus', () => {
    const base = sceneSignature({ elements: [el('a'), el('b')] });
    expect(sceneSignature({ elements: [el('a', 2, 9), el('b')] })).not.toBe(base);
    expect(sceneSignature({ elements: [el('a'), el('b'), el('c')] })).not.toBe(base);
    expect(sceneSignature({ elements: [el('a'), el('b', 2, 3, true)] })).not.toBe(base);
  });

  it('elemen terhapus sama dengan tidak ada', () => {
    expect(sceneSignature({ elements: [el('a'), el('x', 3, 1, true)] })).toBe(
      sceneSignature({ elements: [el('a')] }),
    );
  });
});

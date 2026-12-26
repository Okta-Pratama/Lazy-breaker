import { emptyScene, type Scene } from '@lazy-breaker/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { draftRescue } from './draft-rescue';
import { clearRescueNotes } from './rescue-store';

const image = (id: string): Scene => ({
  elements: [
    { id, type: 'image', version: 1, versionNonce: 1, isDeleted: false, fileId: `f-${id}` },
  ],
  appState: {},
  files: { [`f-${id}`]: { id: `f-${id}`, mimeType: 'image/png', created: 1, dataURL: 'data:x' } },
});
const note = (scene: Scene) => ({ scene, baseVersion: 1, drafts: [] });

beforeEach(() => localStorage.clear());

describe('draftRescue', () => {
  it('per akun: akun lain di perangkat yang sama tidak melihat catatannya', () => {
    const mine = draftRescue('okta');
    mine.write('papan', note(image('a')));
    expect(mine.ids()).toEqual(['papan']);
    expect(mine.read('papan')).toEqual(note(image('a')));
    expect(draftRescue('raka').ids()).toEqual([]);
    expect(draftRescue('raka').read('papan')).toBeNull();
    mine.remove('papan');
    expect(mine.ids()).toEqual([]);
  });

  it('tempatnya penuh: dicatat tanpa isi gambar supaya coretannya tetap selamat', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem');
    set.mockImplementationOnce(() => {
      throw new DOMException('penuh', 'QuotaExceededError');
    });
    const mine = draftRescue('okta');
    mine.write('papan', note(image('a')));
    set.mockRestore();
    const read = mine.read('papan')?.scene;
    expect(read?.elements.map((e) => e.id)).toEqual(['a']);
    expect(read?.files['f-a']).not.toHaveProperty('dataURL');
  });

  it('catatan rusak tidak menghalangi papan dibuka', () => {
    localStorage.setItem('lb:board-draft:okta:papan', '{"rusak');
    expect(draftRescue('okta').read('papan')).toBeNull();
  });

  it('keluar dari akun menghapus semua catatan, tanpa menyentuh yang lain', () => {
    localStorage.setItem('lb-ui', 'gelap');
    draftRescue('okta').write('satu', note(emptyScene()));
    draftRescue('okta').write('dua', note(emptyScene()));
    localStorage.setItem('lb:book-page:okta:satu', '{}');
    clearRescueNotes();
    expect(Object.keys(localStorage)).toEqual(['lb-ui']);
  });
});

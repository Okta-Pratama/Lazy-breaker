import { describe, expect, it } from 'vitest';
import type { Scene } from './blb';
import { decodeDraftNote, encodeDraftNote } from './draft-note';

const scene: Scene = {
  elements: [
    {
      id: 'a',
      type: 'rectangle',
      version: 3,
      versionNonce: 7,
      isDeleted: false,
      customData: { lbPath: { loops: [] } },
    },
  ],
  appState: { viewBackgroundColor: '#ffffff', lbColors: ['#112233'] },
  files: {},
};
const note = { scene, baseVersion: 4, drafts: ['2026-12-25T10:00:00.000Z'] };

describe('catatan darurat papan', () => {
  it('ditulis lalu dibaca kembali utuh', () => {
    expect(decodeDraftNote(encodeDraftNote(note))).toEqual(note);
  });

  it('benda yang sudah dihapus tidak ikut', () => {
    const [first] = scene.elements;
    if (!first) throw new Error('kosong');
    const elements = [first, { ...first, id: 'b', isDeleted: true }];
    const read = decodeDraftNote(encodeDraftNote({ ...note, scene: { ...scene, elements } }));
    expect(read?.scene.elements.map((e) => e.id)).toEqual(['a']);
  });

  it('catatan yang rusak atau terpotong dianggap tidak ada', () => {
    const body = encodeDraftNote(note);
    expect(decodeDraftNote(body.slice(0, -5))).toBeNull();
    expect(decodeDraftNote('null')).toBeNull();
    expect(decodeDraftNote('{"baseVersion":1}')).toBeNull();
    expect(decodeDraftNote(body.replace('"baseVersion":4', '"baseVersion":"4"'))).toBeNull();
    expect(decodeDraftNote(body.replace('"id":"a"', '"id":""'))).toBeNull();
  });
});

import type { Layer } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import { ancestorsOf, visibleRows } from './layer-view';

const layer = (id: string, children: Layer[] = [], hidden = false): Layer => ({
  id,
  kind: children.length > 0 ? 'frame' : 'element',
  type: 'rectangle',
  name: id,
  text: '',
  hidden,
  locked: false,
  elementIds: [id],
  selectIds: [id],
  children,
});
const tree = [
  layer('Beranda', [layer('Tombol', [layer('Teks')]), layer('Judul')], true),
  layer('Coretan'),
];
const rows = (expanded: string[], query = '', selected: string[] = []) =>
  visibleRows(tree, {
    expanded: new Set(expanded),
    selected: new Set(selected),
    label: (l) => l.name,
    query,
  });

describe('visibleRows', () => {
  it('hanya yang dibuka yang menampilkan isinya', () => {
    expect(rows([]).map((r) => r.layer.id)).toEqual(['Beranda', 'Coretan']);
    expect(rows(['Beranda']).map((r) => [r.layer.id, r.depth])).toEqual([
      ['Beranda', 0],
      ['Tombol', 1],
      ['Judul', 1],
      ['Coretan', 0],
    ]);
  });
  it('mencari membuka induk dari yang cocok, tanpa membedakan huruf besar', () => {
    expect(rows([], 'TEKS').map((r) => r.layer.id)).toEqual(['Beranda', 'Tombol', 'Teks']);
    expect(rows([], 'tidak ada')).toEqual([]);
  });
  it('menandai isi dari yang terpilih dan dari yang tersembunyi', () => {
    const [, tombol] = rows(['Beranda'], '', ['Beranda']);
    expect(tombol).toMatchObject({ inside: true, covered: true });
  });
});

it('ancestorsOf: dari yang terluar', () => {
  expect(ancestorsOf(tree, 'Teks')).toEqual(['Beranda', 'Tombol']);
  expect(ancestorsOf(tree, 'Coretan')).toEqual([]);
});

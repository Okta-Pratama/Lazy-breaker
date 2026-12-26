import type { Layer } from '@lazy-breaker/core';
import {
  ArrowUpRight,
  Circle,
  Component,
  Diamond,
  Frame,
  Group,
  Image,
  Minus,
  Pencil,
  PenTool,
  Sigma,
  Square,
  Table2,
  Type,
  type LucideIcon,
} from 'lucide-react';

const TYPES = {
  frame: Frame,
  group: Group,
  table: Table2,
  formula: Sigma,
  text: Type,
  rectangle: Square,
  ellipse: Circle,
  diamond: Diamond,
  arrow: ArrowUpRight,
  line: Minus,
  freedraw: Pencil,
  vector: PenTool,
  image: Image,
  other: Component,
} satisfies Record<string, LucideIcon>;

export type LayerType = keyof typeof TYPES;

export const layerType = (layer: Layer): LayerType =>
  layer.type in TYPES ? (layer.type as LayerType) : 'other';

export const layerIcon = (layer: Layer): LucideIcon => TYPES[layerType(layer)];

export interface LayerRow {
  layer: Layer;
  depth: number;
  open: boolean;
  /** Termasuk di dalam baris yang sedang dipilih. */
  inside: boolean;
  /** Tersembunyi karena induknya disembunyikan. */
  covered: boolean;
}

/** Baris yang tampil, urut dari atas. Saat mencari, hanya yang cocok beserta induknya. */
export function visibleRows(
  layers: Layer[],
  options: {
    expanded: ReadonlySet<string>;
    selected: ReadonlySet<string>;
    label: (layer: Layer) => string;
    query: string;
  },
): LayerRow[] {
  const query = options.query.trim().toLocaleLowerCase();
  const matches = (l: Layer): boolean =>
    options.label(l).toLocaleLowerCase().includes(query) || l.children.some(matches);
  const walk = (list: Layer[], depth: number, inside: boolean, covered: boolean): LayerRow[] =>
    list.filter(matches).flatMap((layer) => {
      const childMatches = layer.children.some(matches);
      const open = query ? childMatches : options.expanded.has(layer.id) && childMatches;
      const row = { layer, depth, open, inside, covered };
      if (!open) return [row];
      const deeper = walk(
        layer.children,
        depth + 1,
        inside || options.selected.has(layer.id),
        covered || layer.hidden,
      );
      return [row, ...deeper];
    });
  return walk(layers, 0, false, false);
}

/** Induk dari satu baris, dari yang terluar. */
export function ancestorsOf(layers: Layer[], id: string): string[] {
  for (const layer of layers) {
    if (layer.id === id) return [];
    if (layer.children.some((c) => c.id === id)) return [layer.id];
    const deeper = ancestorsOf(layer.children, id);
    if (deeper.length > 0) return [layer.id, ...deeper];
  }
  return [];
}

/** Nama yang tampil: dari pengguna, dari tulisannya, atau jenis bendanya. */
export const layerName = (
  layer: Layer,
  typeName: (type: ReturnType<typeof layerType>) => string,
): string =>
  layer.name || layer.text.replace(/\s+/g, ' ').slice(0, 80) || typeName(layerType(layer));

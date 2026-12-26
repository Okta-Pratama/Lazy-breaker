import {
  DESIGN_COMPONENTS,
  type DesignComponentKind,
  type DesignFrameKind,
} from '@lazy-breaker/core';
import { ICON_NAMES, type IconName } from './icons';

export type DesignItem =
  | { type: 'frame'; kind: DesignFrameKind }
  | { type: 'component'; kind: DesignComponentKind }
  | { type: 'icon'; kind: IconName }
  /** `kind` = id baris design_components. */
  | { type: 'saved'; kind: string };

/** Penanda isi tarikan dari panel ini; berkas atau teks dari luar tetap diurus Excalidraw. */
export const DESIGN_MIME = 'application/x-lazybreaker-design';

export const FRAMES: DesignItem[] = [
  { type: 'frame', kind: 'phone' },
  { type: 'frame', kind: 'tablet' },
  { type: 'frame', kind: 'laptop' },
  { type: 'frame', kind: 'custom' },
];
export const COMPONENTS: DesignItem[] = DESIGN_COMPONENTS.map((kind) => ({
  type: 'component',
  kind,
}));
export const ICON_ITEMS: DesignItem[] = ICON_NAMES.map((kind) => ({ type: 'icon', kind }));

const SAVED = 'saved:';

function parseItem(value: string): DesignItem | null {
  if (value.startsWith(SAVED)) return { type: 'saved', kind: value.slice(SAVED.length) };
  const known = [...FRAMES, ...COMPONENTS, ...ICON_ITEMS];
  return known.find((item) => `${item.type}:${item.kind}` === value) ?? null;
}

export const readDesignItem = (data: DataTransfer): DesignItem | null =>
  parseItem(data.getData(DESIGN_MIME));

import type { DesignComponentKind, DesignFrameKind } from '@lazy-breaker/core';

export type DesignItem =
  { type: 'frame'; kind: DesignFrameKind } | { type: 'component'; kind: DesignComponentKind };

/** Penanda isi tarikan dari panel ini; berkas atau teks dari luar tetap diurus Excalidraw. */
export const DESIGN_MIME = 'application/x-lazybreaker-design';

export const FRAMES: DesignItem[] = [
  { type: 'frame', kind: 'phone' },
  { type: 'frame', kind: 'laptop' },
];
export const COMPONENTS: DesignItem[] = [
  { type: 'component', kind: 'button' },
  { type: 'component', kind: 'input' },
  { type: 'component', kind: 'card' },
  { type: 'component', kind: 'list' },
  { type: 'component', kind: 'image' },
  { type: 'component', kind: 'topbar' },
];

const parseItem = (value: string): DesignItem | null =>
  [...FRAMES, ...COMPONENTS].find((item) => `${item.type}:${item.kind}` === value) ?? null;

export const readDesignItem = (data: DataTransfer): DesignItem | null =>
  parseItem(data.getData(DESIGN_MIME));

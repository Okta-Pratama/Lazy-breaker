import type { SceneElement } from './blb';
import { boxesOf, boxOf, firstFreeY, GAP, type Box } from './placement';
import { PALETTE, type ElementSkeleton, type LabelSkeleton, type SkeletonBase } from './skeleton';

/**
 * Bahan panel Rancang (06 §4.3): bingkai seukuran layar dan komponen siap pakai. Semuanya bentuk
 * Excalidraw biasa yang dikelompokkan, jadi teks dan warnanya bisa diubah seperti gambar lain.
 */
export const DESIGN_FRAMES = {
  phone: { width: 390, height: 844 },
  laptop: { width: 1366, height: 768 },
} as const;
export type DesignFrameKind = keyof typeof DESIGN_FRAMES;

export const DESIGN_COMPONENTS = ['button', 'input', 'card', 'list', 'image', 'topbar'] as const;
export type DesignComponentKind = (typeof DESIGN_COMPONENTS)[number];

/** Teks awal di dalam komponen; datang dari i18n aplikasi. */
export interface DesignLabels {
  button: string;
  input: string;
  placeholder: string;
  card: string;
  topbar: string;
  menu: string;
}

export interface FrameSkeleton extends SkeletonBase, Box {
  type: 'frame';
  name: string;
  children: string[];
}

interface Point {
  x: number;
  y: number;
}

const FRAME_GAP = 80;
const MARGIN = 24;
/** Lebar isi layar HP (390 dikurangi tepinya); di laptop dan kanvas bebas dipakai lebar yang sama. */
const CONTENT_WIDTH = 342;
const LAPTOP_BUTTON_WIDTH = 160;
/** Id huruf Nunito di Excalidraw: rapi, bukan tulisan tangan. */
export const DESIGN_FONT = 6;
const BAR = '#ced4da';

const aliveFrames = (elements: readonly SceneElement[]) =>
  elements.filter((e) => e.type === 'frame' && !e.isDeleted);

function unusedName(name: string, elements: readonly SceneElement[]): string {
  const used = new Set(aliveFrames(elements).map((f) => f.name));
  let next = name;
  for (let n = 2; used.has(next); n += 1) next = `${name} ${String(n)}`;
  return next;
}

/** Bingkai baru di kanan isi yang ada, supaya layar-layar rancangan berjajar. */
export function createDesignFrame(
  kind: DesignFrameKind,
  name: string,
  elements: readonly SceneElement[],
  view: Box,
  newId: () => string,
  at?: Point,
): FrameSkeleton {
  const size = DESIGN_FRAMES[kind];
  const boxes = boxesOf(elements);
  const frames = boxesOf(aliveFrames(elements));
  let x = view.x + view.width / 2 - size.width / 2;
  let y = view.y + view.height / 2 - size.height / 2;
  if (at) {
    x = at.x - size.width / 2;
    y = at.y;
  } else if (boxes.length > 0) {
    x = Math.max(...boxes.map((b) => b.x + b.width)) + FRAME_GAP;
    y = Math.min(...(frames.length > 0 ? frames : boxes).map((b) => b.y));
  }
  return {
    id: newId(),
    type: 'frame',
    name: unusedName(name, elements),
    children: [],
    x: Math.round(x),
    y: Math.round(y),
    ...size,
  };
}

const contains = (box: Box, p: Point) =>
  p.x >= box.x && p.x <= box.x + box.width && p.y >= box.y && p.y <= box.y + box.height;

/** Bingkai paling depan di satu titik kanvas. */
export function frameAt(elements: readonly SceneElement[], point: Point): SceneElement | null {
  return (
    aliveFrames(elements).findLast((f) => {
      const box = boxOf(f);
      return box !== null && contains(box, point);
    }) ?? null
  );
}

/** Tujuan komponen yang diketuk: bingkai terpilih, lalu bingkai di tengah layar, lalu kanvas. */
export function frameForDesign(
  elements: readonly SceneElement[],
  selectedIds: readonly string[],
  view: Box,
): SceneElement | null {
  const selected = new Set(selectedIds);
  const wanted = new Set(
    elements.flatMap((e) => (selected.has(e.id) && !e.isDeleted ? [e.id, e.frameId] : [])),
  );
  return (
    aliveFrames(elements).find((f) => wanted.has(f.id)) ??
    frameAt(elements, { x: view.x + view.width / 2, y: view.y + view.height / 2 })
  );
}

const base = { strokeColor: PALETTE.stroke, strokeWidth: 2, roughness: 0 } as const;
/** Radius sama dengan tombol dan kartu di aplikasi; bawaan Excalidraw jauh lebih bulat. */
const rounded = { type: 3, value: 10 } as const;

/** Bagian-bagian komponen dengan titik asal (0, 0); tingginya dipakai untuk mencari tempat. */
function draw(
  kind: DesignComponentKind,
  l: DesignLabels,
  width: number,
  newId: () => string,
): { height: number; parts: ElementSkeleton[] } {
  const box = (
    y: number,
    height: number,
    extra: { backgroundColor?: string; label?: LabelSkeleton } = {},
  ): ElementSkeleton => ({
    ...base,
    id: newId(),
    type: 'rectangle',
    x: 0,
    y,
    width,
    height,
    roundness: rounded,
    fillStyle: 'solid',
    ...extra,
  });
  const text = (
    x: number,
    y: number,
    value: string,
    extra: { fontSize?: number; textAlign?: 'right'; strokeColor?: string } = {},
  ): ElementSkeleton => ({
    ...base,
    id: newId(),
    type: 'text',
    x,
    y,
    text: value,
    fontSize: 16,
    fontFamily: DESIGN_FONT,
    ...extra,
  });
  /** Pengganti sebaris tulisan. */
  const bar = (x: number, y: number, length: number): ElementSkeleton => ({
    ...base,
    id: newId(),
    type: 'rectangle',
    x,
    y,
    width: Math.round(length),
    height: 8,
    roundness: rounded,
    strokeColor: 'transparent',
    backgroundColor: BAR,
    fillStyle: 'solid',
  });

  switch (kind) {
    case 'button':
      return {
        height: 48,
        parts: [
          box(0, 48, {
            backgroundColor: PALETTE.stroke,
            label: {
              text: l.button,
              fontSize: 16,
              fontFamily: DESIGN_FONT,
              strokeColor: '#ffffff',
            },
          }),
        ],
      };
    case 'input':
      return {
        height: 76,
        parts: [
          text(0, 0, l.input),
          box(28, 48),
          text(14, 41, l.placeholder, { strokeColor: PALETTE.muted }),
        ],
      };
    case 'card':
      return {
        height: 128,
        parts: [
          box(0, 128),
          text(20, 18, l.card, { fontSize: 20 }),
          bar(20, 64, (width - 40) * 0.9),
          bar(20, 88, (width - 40) * 0.6),
        ],
      };
    case 'list': {
      const row = 64;
      const gap = 12;
      return {
        height: row * 3 + gap * 2,
        parts: [0.55, 0.4, 0.65].flatMap((share, i) => {
          const y = i * (row + gap);
          const dot: ElementSkeleton = {
            ...base,
            id: newId(),
            type: 'ellipse',
            x: 16,
            y: y + 16,
            width: 32,
            height: 32,
            strokeColor: 'transparent',
            backgroundColor: BAR,
            fillStyle: 'solid',
          };
          return [box(y, row), dot, bar(64, y + 28, (width - 80) * share)];
        }),
      };
    }
    case 'image': {
      const height = 200;
      const mountains: ElementSkeleton = {
        ...base,
        id: newId(),
        type: 'line',
        x: 0,
        y: 150,
        width,
        height: 80,
        strokeColor: PALETTE.muted,
        points: [
          [0, 0],
          [width * 0.32, -80],
          [width * 0.55, -20],
          [width * 0.73, -60],
          [width, 0],
        ],
      };
      return { height, parts: [box(0, height, { backgroundColor: PALETTE.gray }), mountains] };
    }
    case 'topbar':
      return {
        height: 56,
        parts: [
          text(MARGIN, 15, l.topbar, { fontSize: 20 }),
          text(width - MARGIN, 18, l.menu, { textAlign: 'right' }),
          {
            ...base,
            id: newId(),
            type: 'line',
            x: 0,
            y: 56,
            width,
            height: 0,
            points: [
              [0, 0],
              [width, 0],
            ],
          },
        ],
      };
  }
}

/** Komponen baru: di bawah isi bingkai yang ada, di titik lepasnya, atau di tengah layar. */
export function createDesignComponent(
  kind: DesignComponentKind,
  labels: DesignLabels,
  elements: readonly SceneElement[],
  target: { frame: SceneElement | null; view: Box; at?: Point },
  newId: () => string,
): ElementSkeleton[] {
  const area = target.frame ? boxOf(target.frame) : null;
  const wide = area !== null && area.width > CONTENT_WIDTH * 2;
  let width = CONTENT_WIDTH;
  if (kind === 'topbar' && area) width = area.width;
  else if (kind === 'button' && wide) width = LAPTOP_BUTTON_WIDTH;
  else if (area) width = Math.max(MARGIN, Math.min(width, area.width - MARGIN * 2));

  const { height, parts } = draw(kind, labels, width, newId);
  const within = area ?? target.view;
  let x = within.x + within.width / 2 - width / 2;
  let y = within.y + within.height / 2 - height / 2;
  if (target.at) {
    x = target.at.x - width / 2;
    y = target.at.y - height / 2;
  } else if (area) {
    const inset = kind === 'topbar' ? 0 : MARGIN;
    x = area.x + inset;
    const bottom = area.y + area.height;
    // Jaraknya ikut dihitung sebagai isi, supaya tidak ada yang menempel di garis menu atas.
    const others = boxesOf(elements.filter((e) => e.frameId === target.frame?.id)).map((b) => ({
      ...b,
      height: b.height + GAP,
    }));
    y =
      firstFreeY({ x, y: area.y + inset, width, height }, others, bottom, 0) ??
      Math.max(area.y, bottom - inset - height);
  } else {
    y = firstFreeY({ x, y, width, height }, boxesOf(elements), within.y + within.height) ?? y;
  }

  const groupIds = [newId()];
  return parts.map((part) => ({
    ...part,
    x: Math.round(x) + part.x,
    y: Math.round(y) + part.y,
    groupIds,
    ...('label' in part && part.label ? { label: { ...part.label, groupIds } } : {}),
  }));
}

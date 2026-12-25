import type { SceneElement } from './blb';
import { withEffects, type Effects } from './effects';
import {
  boxOf,
  MARGIN,
  spotBeside,
  spotFor,
  type Box,
  type PlaceTarget,
  type Spot,
} from './placement';
import {
  PALETTE,
  type ElementSkeleton,
  type LabelSkeleton,
  type ShapeSkeleton,
  type SkeletonBase,
} from './skeleton';
import { strokeLines, type Stroke } from './strokes';

/**
 * Bahan panel Rancang (06 §4.3): bingkai seukuran layar dan komponen siap pakai. Semuanya bentuk
 * Excalidraw biasa yang dikelompokkan, jadi teks dan warnanya bisa diubah seperti gambar lain.
 */
export const DESIGN_FRAMES = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  laptop: { width: 1366, height: 768 },
  /** Awal saja; ukurannya diubah di panel Gaya. */
  custom: { width: 480, height: 480 },
} as const;
export type DesignFrameKind = keyof typeof DESIGN_FRAMES;

export const DESIGN_COMPONENTS = [
  'button',
  'input',
  'card',
  'list',
  'image',
  'topbar',
  'navbar',
  'tabs',
  'dialog',
  'switch',
  'checkbox',
  'avatar',
] as const;
export type DesignComponentKind = (typeof DESIGN_COMPONENTS)[number];

/** Teks awal di dalam komponen; datang dari i18n aplikasi. */
export interface DesignLabels {
  button: string;
  input: string;
  placeholder: string;
  card: string;
  topbar: string;
  menu: string;
  navbar: [string, string, string, string];
  tabs: [string, string, string];
  dialog: string;
  dialogText: string;
  cancel: string;
  confirm: string;
  setting: string;
  option: string;
  avatar: string;
}

/** Ikon di dalam komponen; bentuknya dibaca aplikasi dari pustaka ikonnya. */
export interface DesignIcons {
  navbar: [Stroke[], Stroke[], Stroke[], Stroke[]];
  avatar: Stroke[];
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

/** Lebar isi layar HP (390 dikurangi tepinya); di laptop dan kanvas bebas dipakai lebar yang sama. */
const CONTENT_WIDTH = 342;
const LAPTOP_BUTTON_WIDTH = 160;
const ICON_SIZE = 24;
const AVATAR_SIZE = 56;
/** Id huruf Nunito di Excalidraw: rapi, bukan tulisan tangan. */
export const DESIGN_FONT = 6;
const BAR = '#ced4da';
const WHITE = '#ffffff';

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
  const spot = at
    ? { x: Math.round(at.x - size.width / 2), y: Math.round(at.y) }
    : spotBeside(size, elements, view);
  return {
    id: newId(),
    type: 'frame',
    name: unusedName(name, elements),
    children: [],
    ...spot,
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
  icons: DesignIcons,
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
    extra: { fontSize?: number; textAlign?: 'right' | 'center'; strokeColor?: string } = {},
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
  /** Bentuk tanpa garis tepi. */
  const fill = (
    type: 'rectangle' | 'ellipse',
    at: Box,
    backgroundColor: string,
    extra: { roundness?: ShapeSkeleton['roundness']; label?: LabelSkeleton } = {},
  ): ShapeSkeleton => ({
    ...base,
    id: newId(),
    type,
    ...at,
    strokeColor: 'transparent',
    backgroundColor,
    fillStyle: 'solid',
    ...extra,
  });
  const icon = (strokes: Stroke[], x: number, y: number, size: number, color: string) =>
    strokeLines(strokes, { x, y, size, color }, newId);
  const label = (value: string, strokeColor: string = PALETTE.stroke): LabelSkeleton => ({
    text: value,
    fontSize: 16,
    fontFamily: DESIGN_FONT,
    strokeColor,
  });

  switch (kind) {
    case 'button':
      return {
        height: 48,
        parts: [
          box(0, 48, {
            backgroundColor: PALETTE.stroke,
            label: label(l.button, WHITE),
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
    case 'navbar': {
      const height = 72;
      const step = width / l.navbar.length;
      return {
        height,
        parts: [
          fill('rectangle', { x: 0, y: 0, width, height }, WHITE, { roundness: null }),
          {
            ...base,
            id: newId(),
            type: 'line',
            x: 0,
            y: 0,
            width,
            height: 0,
            points: [
              [0, 0],
              [width, 0],
            ],
          },
          ...l.navbar.flatMap((name, i) => {
            const center = Math.round(step * (i + 0.5));
            const color = i === 0 ? PALETTE.stroke : PALETTE.muted;
            return [
              ...icon(icons.navbar[i] ?? [], center - ICON_SIZE / 2, 12, ICON_SIZE, color),
              text(center, 43, name, { fontSize: 12, textAlign: 'center', strokeColor: color }),
            ];
          }),
        ],
      };
    }
    case 'tabs': {
      const pad = 4;
      const step = (width - pad * 2) / l.tabs.length;
      return {
        height: 44,
        parts: [
          fill('rectangle', { x: 0, y: 0, width, height: 44 }, PALETTE.gray, {
            roundness: rounded,
          }),
          ...l.tabs.map((name, i) =>
            fill(
              'rectangle',
              { x: Math.round(pad + step * i), y: pad, width: Math.round(step), height: 36 },
              i === 0 ? WHITE : 'transparent',
              {
                roundness: { type: 3, value: 8 },
                label: label(name, i === 0 ? PALETTE.stroke : PALETTE.muted),
              },
            ),
          ),
        ],
      };
    }
    case 'dialog': {
      const height = 188;
      const pad = 20;
      const half = Math.round((width - pad * 2 - 12) / 2);
      const button = (x: number, backgroundColor: string, value: string, color: string) => ({
        ...box(120, 48, { backgroundColor, label: label(value, color) }),
        x,
        width: half,
      });
      const sheet = fill('rectangle', { x: 0, y: 0, width, height }, WHITE, {
        roundness: { type: 3, value: 16 },
      });
      return {
        height,
        parts: [
          withFx(sheet, { shadow: { x: 0, y: 8, blur: 32, color: '#000000', opacity: 20 } }),
          text(pad, 20, l.dialog, { fontSize: 20 }),
          text(pad, 58, l.dialogText, { strokeColor: PALETTE.muted }),
          button(pad, WHITE, l.cancel, PALETTE.stroke),
          button(width - pad - half, PALETTE.stroke, l.confirm, WHITE),
        ],
      };
    }
    case 'switch': {
      const [w, h, knob] = [48, 28, 20];
      const track = fill('rectangle', { x: width - w, y: 0, width: w, height: h }, PALETTE.stroke);
      return {
        height: h,
        parts: [
          text(0, 3, l.setting),
          withFx(track, { corners: [h / 2, h / 2, h / 2, h / 2] }),
          fill('ellipse', { x: width - knob - 4, y: 4, width: knob, height: knob }, WHITE),
        ],
      };
    }
    case 'checkbox':
      return {
        height: 24,
        parts: [
          fill('rectangle', { x: 0, y: 0, width: 24, height: 24 }, PALETTE.stroke, {
            roundness: { type: 3, value: 6 },
          }),
          {
            ...base,
            id: newId(),
            type: 'line',
            x: 7,
            y: 12.5,
            width: 10,
            height: 7,
            strokeColor: WHITE,
            points: [
              [0, 0],
              [3.5, 3.5],
              [10, -3.5],
            ],
          },
          text(36, 1, l.option),
        ],
      };
    case 'avatar':
      return {
        height: AVATAR_SIZE,
        parts: [
          fill('ellipse', { x: 0, y: 0, width, height: width }, PALETTE.gray),
          ...icon(icons.avatar, (width - 28) / 2, (width - 28) / 2, 28, PALETTE.muted),
        ],
      };
  }
}

/** Pasang efek pada kerangka; warnanya ditulis seperti yang diharapkan `syncEffects`. */
const withFx = (shape: ShapeSkeleton, fx: Effects): ShapeSkeleton => ({
  ...shape,
  ...withEffects({ version: 0, versionNonce: 0, isDeleted: false, ...shape }, fx),
});

const SPOTS: Partial<Record<DesignComponentKind, Spot>> = {
  topbar: 'top',
  navbar: 'bottom',
  dialog: 'center',
};

/** Komponen baru: di bawah isi bingkai yang ada, di titik lepasnya, atau di tengah layar. */
export function createDesignComponent(
  kind: DesignComponentKind,
  labels: DesignLabels,
  elements: readonly SceneElement[],
  target: PlaceTarget,
  icons: DesignIcons,
  newId: () => string,
): ElementSkeleton[] {
  const area = target.frame ? boxOf(target.frame) : null;
  const wide = area !== null && area.width > CONTENT_WIDTH * 2;
  let width = CONTENT_WIDTH;
  const spot = SPOTS[kind] ?? 'flow';
  if (kind === 'avatar') width = AVATAR_SIZE;
  else if ((spot === 'top' || spot === 'bottom') && area) width = area.width;
  else if (kind === 'button' && wide) width = LAPTOP_BUTTON_WIDTH;
  else if (area) width = Math.max(MARGIN, Math.min(width, area.width - MARGIN * 2));

  const { height, parts } = draw(kind, labels, icons, width, newId);
  const placed = place(parts, { width, height }, spot, elements, target, newId);
  return kind === 'avatar' ? named(placed, labels.avatar) : placed;
}

/** Yang tanpa tulisan di dalamnya diberi nama, supaya bisa dikenali di Lapisan. */
const named = (parts: ElementSkeleton[], name: string): ElementSkeleton[] =>
  parts.map((part) => ({
    ...part,
    customData: { lbGroupNames: { [part.groupIds?.[0] ?? '']: name } },
  }));

/** Ikon sebagai garis biasa. */
export function createDesignIcon(
  strokes: readonly Stroke[],
  name: string,
  elements: readonly SceneElement[],
  target: PlaceTarget,
  newId: () => string,
): ElementSkeleton[] {
  const size = { width: ICON_SIZE, height: ICON_SIZE };
  const lines = strokeLines(strokes, { x: 0, y: 0, size: ICON_SIZE, color: PALETTE.stroke }, newId);
  return named(place(lines, size, 'flow', elements, target, newId), name);
}

function place(
  parts: ElementSkeleton[],
  size: { width: number; height: number },
  spot: Spot,
  elements: readonly SceneElement[],
  target: PlaceTarget,
  newId: () => string,
): ElementSkeleton[] {
  const { x, y } = spotFor(size, spot, elements, target);
  const groupIds = [newId()];
  return parts.map((part) => ({
    ...part,
    x: x + part.x,
    y: y + part.y,
    groupIds,
    ...('label' in part && part.label ? { label: { ...part.label, groupIds } } : {}),
  }));
}

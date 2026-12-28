import { z } from 'zod';
import type { PageBox } from './boxes';

/**
 * Kertas buku: ukurannya sama di semua perangkat (folio, 215 x 330 mm), jadi letak tulisan tidak pernah
 * berubah; layar hanya memperbesar atau memperkecilnya. Semua angka di sini satuan halaman.
 */
export const PAGE_WIDTH = 716;
export const PAGE_HEIGHT = 1099;
export const LINE = 28;
/** Tepi atas baris tulisan pertama; 37 baris muat di bawahnya. */
export const FIRST_LINE = 40;
/** Batas bawah tulisan; di bawahnya nomor halaman. */
export const TEXT_BOTTOM = FIRST_LINE + LINE * 37;
/** Garis tepi buku, lalu awal dan akhir tulisan. */
export const MARGIN_X = 37;
export const TEXT_X = 54;
export const TEXT_RIGHT = 696;
/** Kotak yang mengalir dari atas ke bawah; satu per halaman, jadi id-nya tetap. */
export const MAIN_BOX = 'main';
/** Judul memakai baris pertama, lalu satu baris kosong. */
export const MAIN_Y = FIRST_LINE + LINE * 2;

/** Lebar bawaan tulisan utama saat kertasnya masih A5 (About #245). */
const OLD_MAIN_WIDTH = 406;

const MIN_WIDTH = 48;
const MIN_TEXT_WIDTH = 80;
const SNAP = 8;

export interface DocNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNode[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

const docNodeSchema: z.ZodType<DocNode> = z.lazy(() =>
  z.looseObject({
    type: z.string(),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(docNodeSchema).optional(),
    text: z.string().optional(),
  }),
);

const frame = { id: z.string(), x: z.number(), y: z.number(), w: z.number().positive() };
export const INK_COLORS = ['ink', 'sky'] as const;
const colorSchema = z.enum(INK_COLORS);
export type InkColor = z.infer<typeof colorSchema>;

const knownBoxSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    ...frame,
    doc: docNodeSchema,
    color: colorSchema.optional(),
  }),
  z.object({
    kind: z.literal('image'),
    ...frame,
    h: z.number().positive(),
    path: z.string().min(1),
  }),
  z.object({
    kind: z.literal('board'),
    ...frame,
    h: z.number().positive(),
    whiteboardId: z.string(),
    frameId: z.string().nullable(),
  }),
  z.object({
    kind: z.literal('ink'),
    id: z.string(),
    x: z.number(),
    y: z.number(),
    color: colorSchema,
    /** x, y bergantian. */
    points: z.array(z.number()).min(2),
  }),
]);
export type KnownBox = z.infer<typeof knownBoxSchema>;
export type BoxOf<K extends KnownBox['kind']> = Extract<KnownBox, { kind: K }>;

const parsed = new WeakMap<PageBox, KnownBox | null>();

/** Isi kotak yang dikenal versi aplikasi ini; `null` = terhapus, rusak, atau dari versi lebih baru. */
export function readBox(box: PageBox): KnownBox | null {
  let known = parsed.get(box);
  if (known === undefined) {
    known = box.deleted ? null : (knownBoxSchema.safeParse(box).data ?? null);
    // Tanpa ini buku lama menulis di separuh kiri kertas. Tersimpan lebarnya saat halamannya diubah.
    if (
      known?.kind === 'text' &&
      known.id === MAIN_BOX &&
      known.x === TEXT_X &&
      known.w === OLD_MAIN_WIDTH
    )
      known = { ...known, w: TEXT_RIGHT - TEXT_X };
    parsed.set(box, known);
  }
  return known;
}

// ---------- letak ----------

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const lineAt = (y: number) => FIRST_LINE + Math.floor((y - FIRST_LINE) / LINE) * LINE;

/** Kotak tulisan baru di tempat yang diketuk. */
export function newTextFrame(x: number, y: number): { x: number; y: number; w: number } {
  const left = x < TEXT_X + 50 ? TEXT_X : Math.min(Math.round(x), TEXT_RIGHT - MIN_TEXT_WIDTH);
  return { x: left, y: clamp(lineAt(y), FIRST_LINE, TEXT_BOTTOM - LINE), w: TEXT_RIGHT - left };
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const nearest = (value: number, targets: number[]) =>
  targets.reduce<number | null>(
    (best, t) =>
      Math.abs(t - value) <= SNAP && (best === null || Math.abs(t - value) < Math.abs(best - value))
        ? t
        : best,
    null,
  );
const edges = (others: readonly Rect[]) => [
  TEXT_X,
  TEXT_RIGHT,
  ...others.flatMap((o) => [o.x, o.x + o.w]),
];

/** Letak kotak saat digeser: menempel ke garis buku dan ke tepi tulisan lain. */
export function placeBox(
  box: Rect,
  others: readonly Rect[],
): { x: number; y: number; guideX: number | null } {
  const targets = edges(others);
  const left = nearest(box.x, targets);
  const right = left === null ? nearest(box.x + box.w, targets) : null;
  const x = left ?? (right === null ? box.x : right - box.w);
  const y = FIRST_LINE + Math.round((box.y - FIRST_LINE) / LINE) * LINE;
  const maxY = PAGE_HEIGHT - box.h;
  const inside = clamp(x, 0, Math.max(0, PAGE_WIDTH - box.w));
  return {
    x: Math.round(inside),
    y: clamp(y > maxY ? lineAt(maxY) : y, FIRST_LINE - LINE, PAGE_HEIGHT - LINE),
    guideX: inside === x ? (left ?? right) : null,
  };
}

export function resizeBox(box: { x: number; w: number }, others: readonly Rect[]): number {
  const right = nearest(box.x + box.w, edges(others)) ?? box.x + box.w;
  return Math.round(clamp(right - box.x, MIN_WIDTH, PAGE_WIDTH - box.x));
}

// ---------- isi ----------

/** Yang berpindah halaman secara utuh. */
const LEAVES = new Set(['paragraph', 'heading', 'codeBlock', 'table', 'horizontalRule']);

/** Potong sebelum alinea ke-`leaf` (dihitung sampai ke dalam daftar, tabel dihitung satu). */
export function splitDoc(doc: DocNode, leaf: number): [DocNode | null, DocNode | null] {
  let index = 0;
  const cut = (node: DocNode): [DocNode | null, DocNode | null] => {
    if (LEAVES.has(node.type)) return index++ < leaf ? [node, null] : [null, node];
    const before: DocNode[] = [];
    const after: DocNode[] = [];
    for (const child of node.content ?? []) {
      const [a, b] = cut(child);
      if (a) before.push(a);
      if (b) after.push(b);
    }
    const rest = after.length > 0 ? { ...node, content: after } : null;
    if (rest && before.length > 0 && node.type === 'orderedList') {
      const start = typeof node.attrs?.start === 'number' ? node.attrs.start : 1;
      const passed = (node.content?.length ?? 0) - after.length;
      rest.attrs = { ...node.attrs, start: start + passed };
    }
    return [before.length > 0 ? { ...node, content: before } : null, rest];
  };
  return cut(doc);
}

export function joinDocs(first: DocNode, next: DocNode | undefined): DocNode {
  return isEmptyDoc(next)
    ? first
    : { ...first, content: [...(first.content ?? []), ...(next?.content ?? [])] };
}

/** Teks polos untuk Cari; rumus ikut sebagai LaTeX-nya. */
export function docText(node: DocNode): string {
  if (node.type === 'text') return node.text ?? '';
  if (node.type === 'formula') return typeof node.attrs?.latex === 'string' ? node.attrs.latex : '';
  if (node.type === 'hardBreak') return '\n';
  const inline = ['paragraph', 'heading', 'codeBlock'].includes(node.type);
  return (node.content ?? [])
    .map(docText)
    .filter((text) => inline || text !== '')
    .join(inline ? '' : '\n');
}

/** Tidak ada tulisan sama sekali, walau mungkin ada baris kosong. */
export function isBlankDoc(node: DocNode | undefined): boolean {
  return (
    node === undefined ||
    (node.content ?? []).every((child) => child.type === 'paragraph' && !child.content?.length)
  );
}

/** Belum pernah ditulisi. Beberapa baris kosong tidak termasuk: itu jarak yang sengaja dibuat. */
export function isEmptyDoc(node: DocNode | undefined): boolean {
  return isBlankDoc(node) && (node?.content?.length ?? 0) <= 1;
}

// ---------- coretan ----------

const round = (n: number) => Math.round(n * 10) / 10;

/** Titik yang berdempetan dibuang supaya satu halaman penuh coretan tetap ringan. */
export function encodeStroke(points: readonly number[]): number[] {
  const kept: [number, number][] = [];
  const close = (a: [number, number], b: [number, number]) =>
    Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5;
  let last: [number, number] | null = null;
  for (let i = 0; i + 1 < points.length; i += 2) {
    last = [points[i] ?? 0, points[i + 1] ?? 0];
    const previous = kept.at(-1);
    if (!previous || !close(previous, last)) kept.push(last);
  }
  // Garis berhenti tepat di ujungnya, menggantikan titik yang terlalu dekat dengannya.
  if (last && kept.at(-1) !== last) {
    if (kept.length > 1) kept.pop();
    kept.push(last);
  }
  return kept.flatMap(([x, y]) => [round(x), round(y)]);
}

export function strokePath(points: readonly number[]): string {
  const at = (i: number) => `${points[i] ?? 0} ${points[i + 1] ?? 0}`;
  if (points.length < 4) return `M${at(0)}L${at(0)}`;
  let path = `M${at(0)}`;
  // Melengkung lewat titik tengah, jadi coretan tidak tampak patah-patah.
  for (let i = 2; i + 3 < points.length; i += 2) {
    const mx = round(((points[i] ?? 0) + (points[i + 2] ?? 0)) / 2);
    const my = round(((points[i + 1] ?? 0) + (points[i + 3] ?? 0)) / 2);
    path += `Q${at(i)} ${mx} ${my}`;
  }
  return `${path}L${at(points.length - 2)}`;
}

/** Penghapus menyentuh garisnya, bukan hanya titik-titiknya. */
export function strokeHit(
  points: readonly number[],
  x: number,
  y: number,
  radius: number,
): boolean {
  for (let i = 0; i + 1 < points.length; i += 2) {
    const ax = points[i] ?? 0;
    const ay = points[i + 1] ?? 0;
    const dx = (points[i + 2] ?? ax) - ax;
    const dy = (points[i + 3] ?? ay) - ay;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : clamp(((x - ax) * dx + (y - ay) * dy) / length, 0, 1);
    if (Math.hypot(x - ax - t * dx, y - ay - t * dy) <= radius) return true;
  }
  return false;
}

// ---------- daftar halaman ----------

/** Nama bab dicatat di halaman pertamanya; halaman sesudahnya ikut bab itu. */
export function chapterGroups<T extends { chapter: string | null }>(
  pages: readonly T[],
): { chapter: string | null; pages: T[] }[] {
  const groups: { chapter: string | null; pages: T[] }[] = [];
  for (const page of pages) {
    const current = groups.at(-1);
    if (!current || page.chapter !== null) groups.push({ chapter: page.chapter, pages: [page] });
    else current.pages.push(page);
  }
  return groups;
}

import { z } from 'zod';
import type { SceneElement } from './blb';
import { PALETTE, type SkeletonBase } from './skeleton';

/**
 * Excalidraw tidak punya elemen rumus. Rumus = gambar SVG yang membawa tulisan aslinya (LaTeX) di
 * `customData.lbFormula`, supaya bisa diubah lagi. Ukuran asli ikut disimpan untuk mengetahui
 * seberapa besar pengguna sudah memperbesarnya.
 */
const lbFormulaSchema = z.object({
  latex: z.string().min(1),
  width: z.number().positive(),
  height: z.number().positive(),
});
export type LbFormulaMeta = z.infer<typeof lbFormulaSchema>;

/** Ukuran huruf rumus baru dalam piksel kanvas; sedikit di atas teks bawaan (20) agar indeks terbaca. */
export const FORMULA_FONT_SIZE = 28;
export const FORMULA_MAX_LENGTH = 2000;
/** Ruang tepi dalam satuan MathJax (1000 = 1 em); goresan miring bisa melewati kotak ukurnya. */
const PADDING = 100;

export interface RenderedFormula extends LbFormulaMeta {
  fileId: string;
}

export interface FormulaSkeleton extends SkeletonBase {
  type: 'image';
  width: number;
  height: number;
  fileId: string;
  status: 'saved';
}

/** `\mleft`/`\mright` hanya dikenal MathLive; penggambar memakai perintah LaTeX biasa. */
export function normalizeFormula(latex: string): string {
  return latex.replaceAll('\\mleft', '\\left').replaceAll('\\mright', '\\right').trim();
}

export type FormulaIssue = 'empty' | 'placeholder' | 'too-long';

const PLACEHOLDER = /\\placeholder(\[[^\]]*\])?\{[^{}]*\}/g;

export function formulaIssue(latex: string): FormulaIssue | null {
  const filled = latex.replace(PLACEHOLDER, '');
  if (filled.trim() === '') return 'empty';
  if (filled !== latex) return 'placeholder';
  return latex.length > FORMULA_MAX_LENGTH ? 'too-long' : null;
}

/**
 * SVG dari MathJax berukuran `ex` dan mengikuti warna teks halaman. Di dalam gambar keduanya tidak
 * berlaku, jadi diganti piksel dan warna garis bawaan kanvas (dibalik Excalidraw di tema gelap).
 */
export function formulaSvg(raw: string): { svg: string; width: number; height: number } | null {
  const box = /viewBox="([^"]+)"/.exec(raw)?.[1]?.trim().split(/\s+/).map(Number);
  if (box?.length !== 4 || !box.every(Number.isFinite)) return null;
  const [x, y, w, h] = box as [number, number, number, number];
  if (w <= 0 || h <= 0) return null;
  const viewWidth = w + PADDING * 2;
  const viewHeight = h + PADDING * 2;
  const width = (viewWidth / 1000) * FORMULA_FONT_SIZE;
  const height = (viewHeight / 1000) * FORMULA_FONT_SIZE;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${width.toFixed(2)}" height="${height.toFixed(2)}" viewBox="${[x - PADDING, y - PADDING, viewWidth, viewHeight].map((n) => String(Number(n.toFixed(1)))).join(' ')}">`;
  const svg = raw.replace(/^<svg[^>]*>/, open).replaceAll('currentColor', PALETTE.stroke);
  return { svg, width, height };
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const LINE_GAP = 16;
const MIN_SCALE = 0.5;

function boxOf(element: SceneElement): Box | null {
  const { x, y, width, height } = element;
  return typeof x === 'number' &&
    typeof y === 'number' &&
    typeof width === 'number' &&
    typeof height === 'number'
    ? { x, y, width, height }
    : null;
}

/** Turunkan kotak sampai tidak menimpa isi lain; null bila tempatnya sudah di luar layar. */
function firstFreeY(box: Box, others: readonly Box[], bottom: number): number | null {
  let y = box.y;
  // Dari atas ke bawah, jadi satu putaran cukup.
  for (const other of [...others].sort((a, b) => a.y - b.y)) {
    const apart =
      other.x >= box.x + box.width ||
      other.x + other.width <= box.x ||
      other.y >= y + box.height ||
      other.y + other.height <= y;
    if (!apart) y = other.y + other.height + LINE_GAP;
  }
  return y + box.height <= bottom ? y : null;
}

/**
 * Rumus baru di tengah layar (`view`, dalam koordinat kanvas). Bila tempatnya terisi, ia turun ke
 * bawahnya, supaya menulis beberapa rumus berurutan tidak saling menimpa.
 */
export function createFormula(
  formula: RenderedFormula,
  elements: readonly SceneElement[],
  view: Box,
  newId: () => string,
): FormulaSkeleton {
  const { latex, fileId } = formula;
  const scale = Math.max(MIN_SCALE, Math.min(1, (view.width * 0.9) / formula.width));
  const width = formula.width * scale;
  const height = formula.height * scale;
  const x = Math.round(view.x + view.width / 2 - width / 2);
  const middle = Math.round(view.y + view.height / 2 - height / 2);
  const others = elements.flatMap((e) => (e.isDeleted ? [] : (boxOf(e) ?? [])));
  const y = firstFreeY({ x, y: middle, width, height }, others, view.y + view.height) ?? middle;
  return {
    id: newId(),
    type: 'image',
    x,
    y: Math.round(y),
    width,
    height,
    fileId,
    status: 'saved',
    customData: {
      lbFormula: {
        latex,
        width: formula.width,
        height: formula.height,
      } satisfies LbFormulaMeta,
    },
  };
}

function metaOf(element: SceneElement): LbFormulaMeta | null {
  const custom = element.customData;
  if (element.type !== 'image' || typeof custom !== 'object' || custom === null) return null;
  const parsed = lbFormulaSchema.safeParse((custom as { lbFormula?: unknown }).lbFormula);
  return parsed.success ? parsed.data : null;
}

/** Rumus yang sedang dipilih, bila pilihannya tepat satu rumus. */
export function formulaOfSelection(
  selected: readonly SceneElement[],
): { id: string; latex: string } | null {
  const [only] = selected;
  if (!only || selected.length !== 1) return null;
  const meta = metaOf(only);
  return meta ? { id: only.id, latex: meta.latex } : null;
}

/**
 * Isi rumus diganti di tempatnya: perbesaran, tepi kiri, dan garis tengahnya tetap. Versi dinaikkan
 * supaya perubahan ikut tersimpan dan tersinkron.
 */
export function replaceFormula(
  element: SceneElement,
  next: RenderedFormula,
  stamp: { nonce: number; now: number },
): SceneElement | null {
  const meta = metaOf(element);
  if (!meta) return null;
  const number = (value: unknown, fallback: number) =>
    typeof value === 'number' ? value : fallback;
  const oldHeight = number(element.height, meta.height);
  const width = next.width * (number(element.width, meta.width) / meta.width);
  const height = next.height * (oldHeight / meta.height);
  return {
    ...element,
    y: number(element.y, 0) + oldHeight / 2 - height / 2,
    width,
    height,
    fileId: next.fileId,
    // Potongan gambar lama tidak berlaku untuk gambar baru.
    crop: null,
    version: element.version + 1,
    versionNonce: stamp.nonce,
    updated: stamp.now,
    customData: {
      ...(element.customData as Record<string, unknown>),
      lbFormula: {
        latex: next.latex,
        width: next.width,
        height: next.height,
      } satisfies LbFormulaMeta,
    },
  };
}

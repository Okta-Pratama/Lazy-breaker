import { z } from 'zod';
import type { SceneElement } from './blb';
import { PALETTE, type ShapeSkeleton } from './skeleton';

/**
 * Excalidraw tidak punya elemen tabel (06 §4). Tabel = persegi per sel + teks terikat,
 * dikelompokkan dengan `groupIds`, dikenali lewat `customData.lbTable`. Mengubah jumlah
 * baris/kolom = membuat ulang tabel dengan isi sel lama dipindahkan.
 */
export interface TableOptions {
  rows: number;
  cols: number;
  cellWidth: number;
  cellHeight: number;
  /** Baris pertama diberi latar sebagai baris judul. */
  header: boolean;
}

export const TABLE_LIMITS = {
  rows: { min: 1, max: 30 },
  cols: { min: 1, max: 12 },
  cellWidth: { min: 40, max: 600 },
  cellHeight: { min: 24, max: 400 },
} as const;

const lbTableSchema = z.object({
  id: z.string().min(1),
  rows: z.number().int().min(1),
  cols: z.number().int().min(1),
  row: z.number().int().min(0),
  col: z.number().int().min(0),
  header: z.boolean(),
  cellWidth: z.number().positive(),
  cellHeight: z.number().positive(),
});
export type LbTableMeta = z.infer<typeof lbTableSchema>;

/** Kolom opsi yang tidak valid (untuk pesan di dialog Tabel). */
export function tableOptionIssues(options: TableOptions): (keyof typeof TABLE_LIMITS)[] {
  return (Object.keys(TABLE_LIMITS) as (keyof typeof TABLE_LIMITS)[]).filter((key) => {
    const value = options[key];
    const { min, max } = TABLE_LIMITS[key];
    return !Number.isInteger(value) || value < min || value > max;
  });
}

/** Sel baris `row` kolom `col`; `texts[row][col]` = isi awal (opsional). */
export function createTable(
  options: TableOptions,
  origin: { x: number; y: number },
  newId: () => string,
  texts: readonly (readonly (string | undefined)[])[] = [],
): ShapeSkeleton[] {
  const tableId = newId();
  const groupIds = [tableId];
  const cells: ShapeSkeleton[] = [];
  for (let row = 0; row < options.rows; row += 1) {
    for (let col = 0; col < options.cols; col += 1) {
      const lbTable: LbTableMeta = { id: tableId, row, col, ...options };
      const cell: ShapeSkeleton = {
        id: newId(),
        type: 'rectangle',
        x: origin.x + col * options.cellWidth,
        y: origin.y + row * options.cellHeight,
        width: options.cellWidth,
        height: options.cellHeight,
        strokeColor: PALETTE.stroke,
        groupIds,
        customData: { lbTable },
      };
      if (options.header && row === 0) {
        cell.backgroundColor = PALETTE.gray;
        cell.fillStyle = 'solid';
      }
      const text = texts[row]?.[col];
      // Sel kosong tanpa label: teks terikat dibuat Excalidraw saat sel diketuk dua kali.
      if (text) cell.label = { text, groupIds };
      cells.push(cell);
    }
  }
  return cells;
}

function metaOf(element: SceneElement): LbTableMeta | null {
  const custom = element.customData;
  if (typeof custom !== 'object' || custom === null) return null;
  const parsed = lbTableSchema.safeParse((custom as { lbTable?: unknown }).lbTable);
  return parsed.success ? parsed.data : null;
}

export interface TableSnapshot {
  options: TableOptions;
  origin: { x: number; y: number };
  /** Isi tiap sel ([baris][kolom]); sel tanpa teks = ''. */
  texts: string[][];
  /** Semua elemen tabel (sel + teks terikat), untuk dihapus saat dibuat ulang. */
  elementIds: string[];
}

export function readTable(
  elements: readonly SceneElement[],
  tableId: string,
): TableSnapshot | null {
  const cells = elements.flatMap((e) => {
    if (e.isDeleted) return [];
    const meta = metaOf(e);
    return meta?.id === tableId ? [{ element: e, meta }] : [];
  });
  const first = cells[0];
  if (!first) return null;

  const { rows, cols, header, cellWidth, cellHeight } = first.meta;
  const texts = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ''));
  const cellIds = new Map(cells.map((c) => [c.element.id, c.meta]));
  const elementIds = cells.map((c) => c.element.id);

  for (const e of elements) {
    if (e.isDeleted || typeof e.containerId !== 'string') continue;
    const meta = cellIds.get(e.containerId);
    if (!meta) continue;
    elementIds.push(e.id);
    const value = typeof e.originalText === 'string' ? e.originalText : e.text;
    const line = texts[meta.row];
    if (line && meta.col < cols && typeof value === 'string') line[meta.col] = value;
  }

  // Posisi tabel = sel kiri atas; bila sel itu sudah dihapus, hitung mundur dari sel lain.
  const anchor = cells.reduce((best, c) =>
    c.meta.row + c.meta.col < best.meta.row + best.meta.col ? c : best,
  );
  const ax = typeof anchor.element.x === 'number' ? anchor.element.x : 0;
  const ay = typeof anchor.element.y === 'number' ? anchor.element.y : 0;
  return {
    options: { rows, cols, header, cellWidth, cellHeight },
    origin: { x: ax - anchor.meta.col * cellWidth, y: ay - anchor.meta.row * cellHeight },
    texts,
    elementIds,
  };
}

export interface TableResize {
  tableId: string;
  remove: string[];
  add: ShapeSkeleton[];
  /** Sel berisi yang berada di luar ukuran baru (untuk konfirmasi sebelum mengecilkan). */
  droppedCells: number;
}

export function resizeTable(
  elements: readonly SceneElement[],
  tableId: string,
  next: Partial<TableOptions>,
  newId: () => string,
): TableResize | null {
  const table = readTable(elements, tableId);
  if (!table) return null;
  const options = { ...table.options, ...next };
  let droppedCells = 0;
  table.texts.forEach((line, row) => {
    line.forEach((text, col) => {
      if (text !== '' && (row >= options.rows || col >= options.cols)) droppedCells += 1;
    });
  });
  const add = createTable(options, table.origin, newId, table.texts);
  return {
    tableId: add[0]?.groupIds?.[0] ?? tableId,
    remove: table.elementIds,
    add,
    droppedCells,
  };
}

/**
 * Id tabel bila semua elemen terpilih (sel atau teks di dalam sel) milik satu tabel; dipakai
 * untuk menampilkan "Ubah ukuran tabel".
 */
export function tableIdOfSelection(
  selected: readonly SceneElement[],
  elements: readonly SceneElement[],
): string | null {
  if (selected.length === 0) return null;
  const byId = new Map(elements.map((e) => [e.id, e]));
  let found: string | null = null;
  for (const e of selected) {
    const container = typeof e.containerId === 'string' ? byId.get(e.containerId) : undefined;
    const meta = metaOf(container ?? e);
    if (!meta || (found !== null && found !== meta.id)) return null;
    found = meta.id;
  }
  return found;
}

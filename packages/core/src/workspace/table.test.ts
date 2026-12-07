import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import type { ShapeSkeleton } from './skeleton';
import {
  createTable,
  readTable,
  resizeTable,
  tableIdOfSelection,
  tableOptionIssues,
  type TableOptions,
} from './table';

function counter(prefix = 'id') {
  let n = 0;
  return () => `${prefix}-${String(++n)}`;
}

const opts: TableOptions = { rows: 2, cols: 3, cellWidth: 100, cellHeight: 40, header: true };

/**
 * Tiru hasil `convertToExcalidrawElements`: kerangka sel → persegi + teks terikat
 * (teks punya containerId; teks yang dibungkus disimpan di `text`, aslinya di `originalText`).
 */
function toScene(cells: ShapeSkeleton[]): SceneElement[] {
  return cells.flatMap((cell) => {
    const rect: SceneElement = {
      id: cell.id,
      type: 'rectangle',
      version: 1,
      versionNonce: 1,
      isDeleted: false,
      x: cell.x,
      y: cell.y,
      groupIds: cell.groupIds,
      customData: cell.customData,
    };
    if (!cell.label) return [rect];
    return [
      rect,
      {
        id: `${cell.id}-text`,
        type: 'text',
        version: 1,
        versionNonce: 1,
        isDeleted: false,
        containerId: cell.id,
        text: cell.label.text.replace(' ', '\n'),
        originalText: cell.label.text,
      },
    ];
  });
}

describe('opsi tabel', () => {
  it('opsi wajar lolos', () => {
    expect(tableOptionIssues(opts)).toEqual([]);
  });
  it('nilai di luar batas atau bukan bilangan bulat ditandai per kolom', () => {
    expect(
      tableOptionIssues({ rows: 0, cols: 13, cellWidth: 20, cellHeight: 1.5, header: false }),
    ).toEqual(['rows', 'cols', 'cellWidth', 'cellHeight']);
  });
});

describe('createTable', () => {
  it('satu persegi per sel, satu grup, metadata lbTable, baris judul berlatar', () => {
    const cells = createTable(opts, { x: 10, y: 20 }, counter());
    expect(cells).toHaveLength(6);
    const tableId = cells[0]?.groupIds?.[0];
    expect(tableId).toBeDefined();
    for (const cell of cells) {
      expect(cell.type).toBe('rectangle');
      expect(cell.groupIds).toEqual([tableId]);
    }
    expect(cells[4]).toMatchObject({
      x: 110,
      y: 60,
      width: 100,
      height: 40,
      customData: {
        lbTable: {
          id: tableId,
          rows: 2,
          cols: 3,
          row: 1,
          col: 1,
          header: true,
          cellWidth: 100,
          cellHeight: 40,
        },
      },
    });
    expect(cells[0]).toMatchObject({ backgroundColor: '#e9ecef', fillStyle: 'solid' });
    expect(cells[3]?.backgroundColor).toBeUndefined();
    // Sel kosong tanpa label: teks dibuat Excalidraw saat sel diketuk dua kali.
    expect(cells.every((c) => c.label === undefined)).toBe(true);
  });

  it('isi sel awal menjadi label yang ikut grup', () => {
    const cells = createTable(opts, { x: 0, y: 0 }, counter(), [['Nama', 'Nilai']]);
    expect(cells[0]?.label).toEqual({ text: 'Nama', groupIds: cells[0]?.groupIds });
    expect(cells[1]?.label?.text).toBe('Nilai');
    expect(cells[2]?.label).toBeUndefined();
  });
});

describe('readTable & resizeTable', () => {
  const cells = createTable(opts, { x: 10, y: 20 }, counter('a'), [
    ['Nama', 'Nilai', 'Catatan'],
    ['Budi Santoso', '90', ''],
  ]);
  const tableId = cells[0]?.groupIds?.[0] ?? '';
  const other: SceneElement = {
    id: 'lain',
    type: 'ellipse',
    version: 1,
    versionNonce: 1,
    isDeleted: false,
  };
  const scene = [...toScene(cells), other];

  it('membaca ukuran, posisi, dan isi sel (teks asli, bukan hasil bungkus)', () => {
    const table = readTable(scene, tableId);
    expect(table).toMatchObject({
      options: opts,
      origin: { x: 10, y: 20 },
      texts: [
        ['Nama', 'Nilai', 'Catatan'],
        ['Budi Santoso', '90', ''],
      ],
    });
    expect(table?.elementIds).toHaveLength(6 + 5);
    expect(table?.elementIds).not.toContain('lain');
  });

  it('tabel tidak dikenal → null', () => {
    expect(readTable(scene, 'tidak-ada')).toBeNull();
    expect(resizeTable(scene, 'tidak-ada', { rows: 3 }, counter())).toBeNull();
  });

  it('menambah baris & kolom mempertahankan isi sel', () => {
    const resized = resizeTable(scene, tableId, { rows: 3, cols: 4 }, counter('b'));
    expect(resized?.droppedCells).toBe(0);
    expect(resized?.remove.sort()).toEqual(readTable(scene, tableId)?.elementIds.sort());
    expect(resized?.add).toHaveLength(12);
    const again = readTable(toScene(resized?.add ?? []), resized?.tableId ?? '');
    expect(again?.texts).toEqual([
      ['Nama', 'Nilai', 'Catatan', ''],
      ['Budi Santoso', '90', '', ''],
      ['', '', '', ''],
    ]);
    expect(again?.origin).toEqual({ x: 10, y: 20 });
  });

  it('mengecilkan tabel melaporkan jumlah sel berisi yang terbuang', () => {
    const resized = resizeTable(scene, tableId, { rows: 1, cols: 1 }, counter('c'));
    expect(resized?.droppedCells).toBe(4);
    expect(resized?.add).toHaveLength(1);
  });

  it('elemen terhapus diabaikan', () => {
    const deleted = scene.map((e) => (e.id === cells[0]?.id ? { ...e, isDeleted: true } : e));
    expect(readTable(deleted, tableId)?.texts[0]?.[0]).toBe('');
  });
});

describe('tableIdOfSelection', () => {
  const cells = toScene(createTable(opts, { x: 0, y: 0 }, counter('s')));
  const tableId = (cells[0]?.customData as { lbTable: { id: string } }).lbTable.id;

  it('semua elemen terpilih milik satu tabel (termasuk teks selnya) → id tabel', () => {
    expect(tableIdOfSelection(cells, cells)).toBe(tableId);
  });

  it('pilihan campuran, kosong, atau elemen biasa → null', () => {
    const plain: SceneElement = {
      id: 'p',
      type: 'text',
      version: 1,
      versionNonce: 1,
      isDeleted: false,
    };
    expect(tableIdOfSelection([...cells, plain], [...cells, plain])).toBeNull();
    expect(tableIdOfSelection([], cells)).toBeNull();
    expect(tableIdOfSelection([plain], [plain])).toBeNull();
  });
});

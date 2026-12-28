import { describe, expect, it } from 'vitest';
import {
  chapterGroups,
  docText,
  encodeStroke,
  isBlankDoc,
  isEmptyDoc,
  joinDocs,
  LINE,
  MAIN_BOX,
  newTextFrame,
  PAGE_HEIGHT,
  PAGE_WIDTH,
  placeBox,
  readBox,
  resizeBox,
  splitDoc,
  strokeHit,
  strokePath,
  TEXT_BOTTOM,
  TEXT_RIGHT,
  TEXT_X,
  FIRST_LINE,
  type DocNode,
} from './page';

const p = (text: string): DocNode => ({
  type: 'paragraph',
  ...(text ? { content: [{ type: 'text', text }] } : {}),
});
const doc = (...content: DocNode[]): DocNode => ({ type: 'doc', content });
const item = (...content: DocNode[]): DocNode => ({ type: 'listItem', content });

describe('kertas', () => {
  it('perbandingannya folio (215 x 330 mm) dan memuat 37 baris', () => {
    expect(PAGE_HEIGHT / PAGE_WIDTH).toBeCloseTo(330 / 215, 2);
    expect(Math.floor((PAGE_HEIGHT - FIRST_LINE) / LINE)).toBe(37);
    expect(TEXT_BOTTOM).toBeLessThan(PAGE_HEIGHT);
  });
  it('tulisan utama dari kertas A5 lama melebar ke tepi folio, kotak lain tetap', () => {
    const old = { v: {}, kind: 'text', x: TEXT_X, y: 96, w: 406, doc: doc(p('a')) };
    expect(readBox({ ...old, id: MAIN_BOX })).toMatchObject({ x: TEXT_X, w: TEXT_RIGHT - TEXT_X });
    expect(readBox({ ...old, id: 'lain' })).toMatchObject({ w: 406 });
    expect(readBox({ ...old, id: MAIN_BOX, w: 200 })).toMatchObject({ w: 200 });
  });

  it('tulisan baru jatuh di baris yang diketuk', () => {
    expect(newTextFrame(200, FIRST_LINE + LINE * 5 + 20)).toEqual({
      x: 200,
      y: FIRST_LINE + LINE * 5,
      w: TEXT_RIGHT - 200,
    });
  });
  it('dekat tepi kiri menempel ke garis tepi, dan di ujung kanan tetap ada ruang menulis', () => {
    expect(newTextFrame(70, 200).x).toBe(TEXT_X);
    const right = newTextFrame(TEXT_RIGHT + 15, 200);
    expect(right.w).toBeGreaterThanOrEqual(80);
    expect(right.x + right.w).toBeLessThanOrEqual(TEXT_RIGHT);
  });
});

describe('menggeser kotak', () => {
  const size = { w: 100, h: 56 };
  it('menempel ke garis buku', () => {
    expect(placeBox({ x: 250, y: FIRST_LINE + LINE * 3 + 5, ...size }, [])).toEqual({
      x: 250,
      y: FIRST_LINE + LINE * 3,
      guideX: null,
    });
  });
  it('menempel ke tepi tulisan lain, kiri maupun kanan', () => {
    const other = { x: 260, y: 40, w: 90, h: 28 };
    expect(placeBox({ x: 255, y: 300, ...size }, [other])).toMatchObject({ x: 260, guideX: 260 });
    expect(placeBox({ x: 246, y: 300, ...size }, [other])).toMatchObject({ x: 250, guideX: 350 });
  });
  it('tidak bisa keluar dari halaman', () => {
    const far = placeBox({ x: 2000, y: 2000, ...size }, []);
    expect(far.x + size.w).toBeLessThanOrEqual(PAGE_WIDTH);
    expect(far.y + size.h).toBeLessThanOrEqual(PAGE_HEIGHT);
    expect(placeBox({ x: -50, y: -50, ...size }, [])).toMatchObject({ x: 0, y: FIRST_LINE - LINE });
  });
  it('lebarnya dibatasi tepi halaman', () => {
    expect(resizeBox({ x: 300, w: 900 }, [])).toBe(PAGE_WIDTH - 300);
    expect(resizeBox({ x: 300, w: 2 }, [])).toBe(48);
    expect(resizeBox({ x: 300, w: TEXT_RIGHT - 300 + 4 }, [])).toBe(TEXT_RIGHT - 300);
  });
});

describe('halaman penuh', () => {
  it('memindahkan alinea yang tidak muat', () => {
    expect(splitDoc(doc(p('a'), p('b'), p('c')), 1)).toEqual([doc(p('a')), doc(p('b'), p('c'))]);
  });
  it('memotong daftar di antara butirnya dan melanjutkan nomornya', () => {
    const list: DocNode = {
      type: 'orderedList',
      attrs: { start: 1 },
      content: [item(p('satu')), item(p('dua')), item(p('tiga'))],
    };
    const [before, after] = splitDoc(doc(p('judul'), list), 3);
    expect(before?.content?.[1]?.content).toHaveLength(2);
    expect(after).toEqual(
      doc({ type: 'orderedList', attrs: { start: 3 }, content: [item(p('tiga'))] }),
    );
  });
  it('tabel berpindah utuh', () => {
    const table: DocNode = {
      type: 'table',
      content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [p('x'), p('y')] }] }],
    };
    expect(splitDoc(doc(p('a'), table, p('b')), 1)).toEqual([doc(p('a')), doc(table, p('b'))]);
  });
  it('tidak ada yang hilang bila semuanya pindah atau tidak ada yang pindah', () => {
    expect(splitDoc(doc(p('a')), 0)).toEqual([null, doc(p('a'))]);
    expect(splitDoc(doc(p('a')), 5)).toEqual([doc(p('a')), null]);
  });
  it('disambung di depan isi halaman berikutnya', () => {
    expect(joinDocs(doc(p('pindah')), doc(p('lama')))).toEqual(doc(p('pindah'), p('lama')));
    expect(joinDocs(doc(p('pindah')), doc(p('')))).toEqual(doc(p('pindah')));
    expect(joinDocs(doc(p('pindah')), undefined)).toEqual(doc(p('pindah')));
  });
});

describe('teks untuk Cari', () => {
  it('satu baris per alinea, rumus ikut sebagai tulisan aslinya', () => {
    const formula: DocNode = { type: 'formula', attrs: { latex: 'x^2' } };
    const text = doc(
      { type: 'paragraph', content: [{ type: 'text', text: 'luas ' }, formula] },
      p('b'),
    );
    expect(docText(text)).toBe('luas x^2\nb');
  });
  it('kosong bila hanya alinea kosong', () => {
    expect(isBlankDoc(doc(p(''), p('')))).toBe(true);
    expect(isEmptyDoc(doc(p('')))).toBe(true);
    // Baris kosong berurutan = jarak yang disengaja.
    expect(isEmptyDoc(doc(p(''), p('')))).toBe(false);
    expect(isEmptyDoc(undefined)).toBe(true);
    expect(isEmptyDoc(doc({ type: 'paragraph', content: [{ type: 'formula' }] }))).toBe(false);
    expect(isEmptyDoc(doc({ type: 'horizontalRule' }))).toBe(false);
  });
});

describe('isi kotak dari server', () => {
  const v = { a: 1 };
  it('mengenali tulisan, gambar, coretan, dan papan', () => {
    expect(readBox({ id: MAIN_BOX, v, kind: 'text', x: 1, y: 2, w: 3, doc: doc() })?.kind).toBe(
      'text',
    );
    expect(
      readBox({ id: 'i', v, kind: 'image', x: 1, y: 2, w: 3, h: 4, path: 'a/b/c.jpg' })?.kind,
    ).toBe('image');
    expect(
      readBox({ id: 'k', v, kind: 'ink', x: 0, y: 0, color: 'ink', points: [1, 2] })?.kind,
    ).toBe('ink');
    expect(
      readBox({
        id: 'b',
        v,
        kind: 'board',
        x: 1,
        y: 2,
        w: 3,
        h: 4,
        whiteboardId: 'w',
        frameId: null,
      })?.kind,
    ).toBe('board');
  });
  it('mengabaikan yang terhapus, rusak, atau dari versi aplikasi yang lebih baru', () => {
    expect(readBox({ id: 'x', v, deleted: true })).toBeNull();
    expect(readBox({ id: 'x', v, kind: 'text', x: 1 })).toBeNull();
    expect(readBox({ id: 'x', v, kind: 'video', x: 1, y: 1 })).toBeNull();
  });
});

describe('coretan', () => {
  it('membuang titik yang berdempetan dan membulatkan sisanya', () => {
    expect(encodeStroke([10, 10, 10.2, 10.1, 20.04, 30.06])).toEqual([10, 10, 20, 30.1]);
  });
  it('titik terakhir selalu ikut, dan satu ketukan tetap terlihat', () => {
    expect(encodeStroke([0, 0, 5, 5, 5.4, 5.4])).toEqual([0, 0, 5.4, 5.4]);
    expect(strokePath(encodeStroke([3, 4]))).toBe('M3 4L3 4');
  });
  it('penghapus mengenai garis di antara dua titik', () => {
    const points = [0, 0, 100, 0];
    expect(strokeHit(points, 50, 5, 8)).toBe(true);
    expect(strokeHit(points, 50, 20, 8)).toBe(false);
    expect(strokeHit([5, 5], 6, 6, 8)).toBe(true);
  });
});

describe('daftar halaman', () => {
  it('halaman tanpa bab ikut bab sebelumnya', () => {
    const pages = [
      { id: '1', chapter: null },
      { id: '2', chapter: 'Aljabar' },
      { id: '3', chapter: null },
      { id: '4', chapter: 'Kalkulus' },
    ];
    expect(chapterGroups(pages).map((g) => [g.chapter, g.pages.map((x) => x.id)])).toEqual([
      [null, ['1']],
      ['Aljabar', ['2', '3']],
      ['Kalkulus', ['4']],
    ]);
  });
});

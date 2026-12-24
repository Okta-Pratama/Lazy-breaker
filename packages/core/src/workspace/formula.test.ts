import { describe, expect, it } from 'vitest';
import type { SceneElement } from './blb';
import {
  createFormula,
  FORMULA_FONT_SIZE,
  formulaIssue,
  formulaOfSelection,
  formulaSvg,
  normalizeFormula,
  replaceFormula,
} from './formula';

const RAW =
  '<svg xmlns="http://www.w3.org/2000/svg" width="2ex" height="1ex" role="img" focusable="false" viewBox="0 -800 2000 1000" aria-hidden="true" style="vertical-align: -1.5ex;"><g stroke="currentColor" fill="currentColor"><path d="M0 0"/></g></svg>';

const image = (patch: Record<string, unknown> = {}): SceneElement => ({
  id: 'f1',
  type: 'image',
  version: 3,
  versionNonce: 7,
  isDeleted: false,
  x: 100,
  y: 50,
  width: 60,
  height: 40,
  angle: 0,
  fileId: 'lama',
  customData: { lbFormula: { latex: 'x^2', width: 60, height: 40 } },
  ...patch,
});

describe('normalizeFormula', () => {
  it('merapikan spasi dan kurung khas MathLive', () => {
    expect(normalizeFormula('  \\mleft(x\\mright)  ')).toBe('\\left(x\\right)');
  });
});

describe('formulaIssue', () => {
  it('mengenali rumus kosong', () => {
    expect(formulaIssue('  ')).toBe('empty');
    expect(formulaIssue('\\placeholder{}')).toBe('empty');
  });
  it('mengenali kotak yang belum diisi', () => {
    expect(formulaIssue('\\frac{1}{\\placeholder{}}')).toBe('placeholder');
    expect(formulaIssue('\\sqrt{\\placeholder[a]{}}')).toBe('placeholder');
  });
  it('mengenali rumus yang terlalu panjang', () => {
    expect(formulaIssue('x'.repeat(2001))).toBe('too-long');
  });
  it('menerima rumus lengkap', () => {
    expect(formulaIssue('\\frac{1}{2}')).toBeNull();
  });
});

describe('formulaSvg', () => {
  it('memberi ukuran piksel, ruang tepi, dan warna tetap', () => {
    const out = formulaSvg(RAW);
    expect(out).not.toBeNull();
    // 1000 satuan MathJax = 1 em; ruang tepi 100 satuan di tiap sisi.
    expect(out?.width).toBeCloseTo((2200 / 1000) * FORMULA_FONT_SIZE);
    expect(out?.height).toBeCloseTo((1200 / 1000) * FORMULA_FONT_SIZE);
    expect(out?.svg).toContain('viewBox="-100 -900 2200 1200"');
    expect(out?.svg).not.toContain('currentColor');
    expect(out?.svg).not.toContain('ex"');
    expect(out?.svg).toContain('<path d="M0 0"/>');
  });
  it('menolak masukan tanpa ukuran', () => {
    expect(formulaSvg('<svg></svg>')).toBeNull();
    expect(formulaSvg('<svg viewBox="0 0 0 10"></svg>')).toBeNull();
  });
});

describe('createFormula', () => {
  it('menaruh rumus di tengah titik yang diberikan beserta tulisan aslinya', () => {
    const el = createFormula(
      { latex: 'x^2', width: 60, height: 40, fileId: 'berkas' },
      [],
      { x: 0, y: 0, width: 400, height: 200 },
      () => 'baru',
    );
    expect(el).toMatchObject({ id: 'baru', type: 'image', x: 170, y: 80, fileId: 'berkas' });
    expect(formulaOfSelection([{ ...image(), ...el }])).toEqual({ id: 'baru', latex: 'x^2' });
  });

  const view = { x: 0, y: 0, width: 400, height: 200 };
  const small = { latex: 'x', width: 60, height: 40, fileId: 'b' };

  it('turun ke bawah isi yang sudah ada, seperti menulis baris berikutnya', () => {
    const busy = [
      image({ x: 170, y: 70, width: 60, height: 40 }),
      image({ x: 150, y: 120, width: 90, height: 20 }),
      image({ x: 170, y: 160, isDeleted: true }),
    ];
    expect(createFormula(small, busy, view, () => 'b')).toMatchObject({ x: 170, y: 156 });
  });
  it('tetap di tengah bila di bawahnya sudah di luar layar', () => {
    const full = [image({ x: 0, y: 0, width: 400, height: 190 })];
    expect(createFormula(small, full, view, () => 'b')).toMatchObject({ x: 170, y: 80 });
  });
  it('rumus lebar diperkecil agar muat di layar, paling kecil setengahnya', () => {
    const wide = { ...small, width: 600, height: 60 };
    const el = createFormula(wide, [], view, () => 'b');
    expect(el.width).toBeCloseTo(360);
    expect(el.height).toBeCloseTo(36);
    // Ukuran asli tetap dicatat, jadi mengubah isinya mempertahankan perkecilan ini.
    expect(el.customData).toMatchObject({ lbFormula: { width: 600, height: 60 } });
    expect(createFormula({ ...wide, width: 4000 }, [], view, () => 'b').width).toBe(2000);
  });
});

describe('formulaOfSelection', () => {
  it('hanya untuk satu rumus', () => {
    expect(formulaOfSelection([image()])).toEqual({ id: 'f1', latex: 'x^2' });
    expect(formulaOfSelection([])).toBeNull();
    expect(formulaOfSelection([image(), image({ id: 'f2' })])).toBeNull();
  });
  it('mengabaikan gambar biasa dan data rusak', () => {
    expect(formulaOfSelection([image({ customData: undefined })])).toBeNull();
    expect(formulaOfSelection([image({ customData: { lbFormula: { latex: 5 } } })])).toBeNull();
  });
});

describe('replaceFormula', () => {
  const next = { latex: 'x^3', width: 90, height: 50, fileId: 'baru' };

  it('mempertahankan perbesaran, tepi kiri, dan garis tengah', () => {
    const out = replaceFormula(image({ width: 120, height: 80 }), next, { nonce: 9, now: 123 });
    expect(out).toMatchObject({
      id: 'f1',
      x: 100,
      width: 180,
      height: 100,
      fileId: 'baru',
      version: 4,
      versionNonce: 9,
      updated: 123,
      customData: { lbFormula: { latex: 'x^3', width: 90, height: 50 } },
    });
    // Tengah lama 50 + 80/2 = 90, jadi y baru = 90 - 100/2.
    expect(out?.y).toBe(40);
  });
  it('tidak membuang data lain pada elemen', () => {
    const el = image({ customData: { lain: 1, lbFormula: { latex: 'x', width: 60, height: 40 } } });
    expect(replaceFormula(el, next, { nonce: 1, now: 1 })?.customData).toMatchObject({ lain: 1 });
  });
  it('menolak elemen yang bukan rumus', () => {
    expect(replaceFormula(image({ customData: null }), next, { nonce: 1, now: 1 })).toBeNull();
  });
});

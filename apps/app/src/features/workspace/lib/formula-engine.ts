import 'mathlive/fonts.css';
import { formulaSvg, normalizeFormula } from '@lazy-breaker/core';
import mathjaxUrl from 'mathjax/es5/tex-svg-full.js?url';
import { MathfieldElement } from 'mathlive';

/** Kolom ketik rumus; bagian MathLive yang dipakai lembar rumus. */
export interface FormulaField {
  element: HTMLElement;
  value: () => string;
  /** `#@` = pilihan atau suku sebelum kursor, `#?` = kotak yang harus diisi. */
  insert: (latex: string) => void;
  run: (command: FormulaCommand) => void;
  focus: () => void;
}
export type FormulaCommand = 'moveToPreviousChar' | 'moveToNextChar' | 'deleteBackward' | 'undo';

export interface FormulaImage {
  latex: string;
  dataURL: string;
  width: number;
  height: number;
}

/** Rumus tidak bisa digambar (perintah tidak dikenal atau kurung tidak lengkap). */
export class FormulaSyntaxError extends Error {
  override name = 'FormulaSyntaxError';
}

export function createFormulaField(options: {
  latex: string;
  label: string;
  /** Koma sebagai tanda desimal (1,5), bukan pemisah daftar. */
  decimalComma: boolean;
  onInput: (latex: string) => void;
  onSubmit: () => void;
}): FormulaField {
  // Huruf sudah dimuat lewat fonts.css (berkas sendiri, tetap ada saat offline); suara dimatikan.
  MathfieldElement.fontsDirectory = null;
  MathfieldElement.soundsDirectory = null;
  MathfieldElement.keypressSound = null;
  MathfieldElement.plonkSound = null;
  MathfieldElement.decimalSeparator = options.decimalComma ? ',' : '.';

  const field = new MathfieldElement();
  field.className = 'lb-formula-field';
  field.setAttribute('aria-label', options.label);
  // Papan ketik bawaan MathLive menutupi layar HP; dipakai papan ketik di dalam lembar.
  field.mathVirtualKeyboardPolicy = 'manual';
  field.value = options.latex;
  field.addEventListener('input', () => options.onInput(field.value));
  field.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Enter' || field.mode === 'latex') return;
      event.preventDefault();
      event.stopPropagation();
      options.onSubmit();
    },
    { capture: true },
  );
  // Menu dan singkatan baru bisa diatur setelah elemennya terpasang di halaman.
  field.addEventListener(
    'mount',
    () => {
      field.menuItems = [];
      field.inlineShortcuts = {
        ...field.inlineShortcuts,
        akar: '\\sqrt{#?}',
        pangkat: '#@^{#?}',
        kali: '\\times',
        bagi: '\\div',
      };
    },
    { once: true },
  );
  return {
    element: field,
    value: () => field.value,
    insert: (latex) => {
      field.insert(latex, { format: 'latex', focus: true, selectionMode: 'placeholder' });
    },
    run: (command) => {
      field.executeCommand(command);
      field.focus();
    },
    focus: () => field.focus(),
  };
}

interface MathJaxGlobal {
  startup: { promise: Promise<void> };
  tex2svg: (latex: string, options: { display: boolean }) => HTMLElement;
}
declare global {
  interface Window {
    MathJax?: unknown;
  }
}

let mathJax: Promise<MathJaxGlobal> | null = null;

/** MathJax hanya tersedia sebagai skrip yang memasang dirinya di `window`, dan dimuat sekali. */
export function loadMathJax(): Promise<MathJaxGlobal> {
  mathJax ??= new Promise<MathJaxGlobal>((resolve, reject) => {
    window.MathJax = {
      startup: { typeset: false },
      options: { enableMenu: false },
      svg: { fontCache: 'none' },
      tex: {
        // Tanpa `require`/`autoload`, supaya tidak pernah mengambil berkas tambahan.
        packages: ['base', 'ams', 'boldsymbol', 'cancel', 'newcommand', 'configmacros'],
        // Perintah milik MathLive yang tidak ada di LaTeX biasa.
        macros: {
          differentialD: '\\mathrm{d}',
          exponentialE: '\\mathrm{e}',
          imaginaryI: '\\mathrm{i}',
          degree: '{^\\circ}',
        },
      },
    };
    const script = document.createElement('script');
    script.src = mathjaxUrl;
    script.onload = () => {
      const loaded = window.MathJax as MathJaxGlobal;
      loaded.startup.promise.then(() => resolve(loaded), reject);
    };
    script.onerror = () => {
      script.remove();
      reject(new Error('MathJax gagal dimuat'));
    };
    document.head.append(script);
  }).catch((error: unknown) => {
    // Percobaan berikutnya memuat ulang (mis. koneksi sempat putus).
    mathJax = null;
    throw error;
  });
  return mathJax;
}

const markups = new Map<string, string>();

/**
 * Gambar kecil untuk tombol papan ketik, mengikuti warna teks. Lewat MathJax, karena CSS yang
 * dibutuhkan `convertLatexToMarkup` milik MathLive ikut mengganti huruf seluruh halaman.
 */
export function formulaMarkup(latex: string): string {
  let markup = markups.get(latex);
  if (markup === undefined) {
    const { tex2svg } = window.MathJax as MathJaxGlobal;
    markup = tex2svg(latex, { display: false }).querySelector('svg')?.outerHTML ?? '';
    markups.set(latex, markup);
  }
  return markup;
}

/** MathJax menulis ukuran dalam `ex` dengan anggapan 1ex = 0,5em, apa pun huruf halamannya. */
const EX = 0.5;

/** Rumus sebagai SVG untuk di dalam teks. `height` dalam em. `null` = LaTeX-nya tidak sah. */
export function formulaElement(
  latex: string,
  display: boolean,
): { svg: SVGSVGElement; height: number } | null {
  const { tex2svg } = window.MathJax as MathJaxGlobal;
  const svg = tex2svg(normalizeFormula(latex), { display }).querySelector('svg');
  if (!svg || svg.querySelector('[data-mml-node="merror"]')) return null;
  const width = parseFloat(svg.getAttribute('width') ?? '') * EX;
  const height = parseFloat(svg.getAttribute('height') ?? '') * EX;
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  const drop = (parseFloat(svg.style.verticalAlign) || 0) * EX;
  svg.style.width = `${width}em`;
  svg.style.height = `${height}em`;
  svg.style.verticalAlign = `${drop}em`;
  return { svg, height };
}

export async function renderFormula(value: string): Promise<FormulaImage> {
  const latex = normalizeFormula(value);
  const { tex2svg } = await loadMathJax();
  const svg = tex2svg(latex, { display: true }).querySelector('svg');
  const image = svg && !svg.querySelector('[data-mml-node="merror"]') && formulaSvg(svg.outerHTML);
  if (!image) throw new FormulaSyntaxError(latex);
  const bytes = new TextEncoder().encode(image.svg);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return {
    latex,
    dataURL: `data:image/svg+xml;base64,${btoa(binary)}`,
    width: image.width,
    height: image.height,
  };
}

/** Tombol papan ketik rumus. `insert` memakai penanda MathLive (`#@`, `#?`). */
export interface FormulaKey {
  id: string;
  insert: string;
  /** Tulisan di tombol; tanpa ini tombolnya digambar dari `face`. */
  text?: string;
  /** LaTeX untuk gambar tombol. */
  face?: string;
  /** Punya nama di i18n (`workspace.formula.keys.<id>`), karena simbolnya sulit dibaca pembaca layar. */
  named?: boolean;
}

const plain = (chars: string): FormulaKey[] =>
  Array.from(chars, (c) => ({ id: c, insert: c, text: c }));
const symbol = (id: string, insert: string, text: string): FormulaKey => ({
  id,
  insert,
  text,
  named: true,
});
const shape = (id: string, insert: string, face: string): FormulaKey => ({
  id,
  insert,
  face,
  named: true,
});

const BOX = '\\square';

export const FORMULA_TABS = ['basic', 'symbols', 'calculus', 'letters'] as const;
export type FormulaTab = (typeof FORMULA_TABS)[number];

export const FORMULA_KEYS: Record<Exclude<FormulaTab, 'letters'>, FormulaKey[]> = {
  basic: [
    ...plain('789'),
    symbol('divide', '\\div', '÷'),
    shape('fraction', '\\frac{#@}{#?}', `\\frac{${BOX}}{${BOX}}`),
    shape('sqrt', '\\sqrt{#0}', `\\sqrt{${BOX}}`),
    ...plain('456'),
    symbol('times', '\\times', '×'),
    shape('square', '#@^{2}', `${BOX}^2`),
    shape('power', '#@^{#?}', `${BOX}^{n}`),
    ...plain('123'),
    symbol('minus', '-', '−'),
    shape('root', '\\sqrt[#?]{#0}', `\\sqrt[n]{${BOX}}`),
    shape('subscript', '#@_{#?}', `${BOX}_{n}`),
    ...plain('0'),
    symbol('comma', ',', ','),
    symbol('equals', '=', '='),
    symbol('plus', '+', '+'),
    shape('parentheses', '\\left(#0\\right)', `(${BOX})`),
    shape('absolute', '\\left|#0\\right|', `|${BOX}|`),
  ],
  symbols: [
    symbol('plusMinus', '\\pm', '±'),
    symbol('notEqual', '\\ne', '≠'),
    symbol('approx', '\\approx', '≈'),
    symbol('less', '<', '<'),
    symbol('greater', '>', '>'),
    symbol('infinity', '\\infty', '∞'),
    symbol('lessEqual', '\\le', '≤'),
    symbol('greaterEqual', '\\ge', '≥'),
    symbol('dot', '\\cdot', '·'),
    symbol('percent', '\\%', '%'),
    symbol('degree', '^{\\circ}', '°'),
    symbol('angle', '\\angle', '∠'),
    symbol('arrow', '\\to', '→'),
    symbol('implies', '\\Rightarrow', '⇒'),
    symbol('iff', '\\Leftrightarrow', '⇔'),
    symbol('therefore', '\\therefore', '∴'),
    symbol('forall', '\\forall', '∀'),
    symbol('exists', '\\exists', '∃'),
    symbol('in', '\\in', '∈'),
    symbol('notIn', '\\notin', '∉'),
    symbol('subset', '\\subset', '⊂'),
    symbol('union', '\\cup', '∪'),
    symbol('intersection', '\\cap', '∩'),
    symbol('emptySet', '\\emptyset', '∅'),
  ],
  calculus: [
    shape('integral', '\\int #?\\,dx', '\\int'),
    shape('definiteIntegral', '\\int_{#?}^{#?}#?\\,dx', '\\int_a^b'),
    shape('doubleIntegral', '\\iint #?\\,dx\\,dy', '\\iint'),
    shape('derivative', '\\frac{d}{dx}#?', '\\tfrac{d}{dx}'),
    shape('prime', "#@'", "f'"),
    shape('partial', '\\partial', '\\partial'),
    shape('gradient', '\\nabla', '\\nabla'),
    shape('limit', '\\lim_{x\\to #?}#?', '\\lim'),
    shape('sum', '\\sum_{#?}^{#?}#?', '\\Sigma'),
    shape('product', '\\prod_{#?}^{#?}#?', '\\Pi'),
    shape('log', '\\log #?', '\\log'),
    shape('logBase', '\\log_{#?}#?', '\\log_n'),
    shape('ln', '\\ln #?', '\\ln'),
    shape('euler', 'e^{#?}', `e^{${BOX}}`),
    shape('function', 'f\\left(#?\\right)', 'f(x)'),
    shape('sin', '\\sin #?', '\\sin'),
    shape('cos', '\\cos #?', '\\cos'),
    shape('tan', '\\tan #?', '\\tan'),
    shape('vector', '\\vec{#@}', '\\vec{v}'),
    shape('mean', '\\bar{#@}', '\\bar{x}'),
    shape(
      'matrix',
      '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}',
      '\\left(\\begin{smallmatrix}a&b\\\\c&d\\end{smallmatrix}\\right)',
    ),
    shape(
      'determinant',
      '\\begin{vmatrix}#?&#?\\\\#?&#?\\end{vmatrix}',
      '\\left|\\begin{smallmatrix}a&b\\\\c&d\\end{smallmatrix}\\right|',
    ),
    shape('binomial', '\\binom{#?}{#?}', '\\tbinom{n}{k}'),
    shape(
      'cases',
      '\\begin{cases}#?\\\\#?\\end{cases}',
      '\\left\\{\\begin{smallmatrix}a\\\\b\\end{smallmatrix}\\right.',
    ),
  ],
};

const GREEK: readonly (readonly [string, string])[] = [
  ['pi', 'π'],
  ['alpha', 'α'],
  ['beta', 'β'],
  ['gamma', 'γ'],
  ['theta', 'θ'],
  ['lambda', 'λ'],
  ['mu', 'μ'],
  ['sigma', 'σ'],
  ['Delta', 'Δ'],
];

export function letterKeys(upper: boolean): FormulaKey[] {
  const latin = 'abcdefghijklmnopqrstuvwxyz';
  return [
    ...plain(upper ? latin.toUpperCase() : latin),
    ...GREEK.map(([name, text]) => ({ id: name, insert: `\\${name}`, text })),
  ];
}

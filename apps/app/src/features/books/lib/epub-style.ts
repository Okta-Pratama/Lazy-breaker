import type { ReaderSettings } from '@lazy-breaker/core';

/** Pengaturan yang benar-benar tampil: temanya sudah pasti, bukan lagi "ikut aplikasi". */
export type ReaderLook = Omit<ReaderSettings, 'theme'> & {
  theme: Exclude<ReaderSettings['theme'], 'auto'>;
};

export function withAppTheme(settings: ReaderSettings, dark: boolean): ReaderLook {
  const { theme } = settings;
  return { ...settings, theme: theme === 'auto' ? (dark ? 'dark' : 'light') : theme };
}

export const READER_THEMES = {
  light: { background: '#ffffff', color: '#262626', link: '#2f6f94' },
  sepia: { background: '#f4ecd8', color: '#433422', link: '#7a4a1e' },
  dark: { background: '#1c1c1c', color: '#e2e2e2', link: '#9cc9e3' },
} as const satisfies Record<ReaderLook['theme'], Record<string, string>>;

const FONT_STACKS: Record<Exclude<ReaderSettings['fontFamily'], 'publisher'>, string> = {
  serif: "Georgia, 'Times New Roman', 'Noto Serif', serif",
  sans: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif",
};

/** Jarak tepi kiri-kanan (atribut `gap` paginator, persen lebar). */
const GAPS: Record<ReaderSettings['margin'], string> = {
  narrow: '4%',
  normal: '7%',
  wide: '12%',
};

/**
 * CSS yang disuntik ke setiap bab (lewat `renderer.setStyles`). Banyak EPUB menetapkan warna
 * dan ukuran sendiri, jadi pengaturan pengguna memakai `!important`. Di tema terang warna
 * penerbit dibiarkan; di sepia/gelap warna teks dipaksa agar tetap terbaca.
 */
export function readerCss(settings: ReaderLook): string {
  const theme = READER_THEMES[settings.theme];
  const forceColors = settings.theme !== 'light';
  const font =
    settings.fontFamily === 'publisher'
      ? ''
      : `body, body *:not(code):not(pre):not(kbd):not(samp) {
  font-family: ${FONT_STACKS[settings.fontFamily]} !important;
}`;
  const colors = forceColors
    ? `body *:not(svg):not(svg *):not(img) {
  color: inherit !important;
  background-color: transparent !important;
  border-color: currentColor !important;
}
a:link, a:visited { color: ${theme.link} !important; }`
    : `a:link, a:visited { color: ${theme.link}; }`;

  return `@namespace epub "http://www.idpf.org/2007/ops";
html {
  color-scheme: ${settings.theme === 'dark' ? 'dark' : 'light'};
  font-size: ${String(settings.fontSize)}% !important;
  background: ${theme.background} !important;
  color: ${theme.color}${forceColors ? ' !important' : ''};
}
body {
  background: transparent !important;
  color: inherit${forceColors ? ' !important' : ''};
}
body, p, li, blockquote, dd {
  line-height: ${String(settings.lineHeight)} !important;
}
p, li, blockquote, dd {
  text-align: start;
  hyphens: auto;
  widows: 2;
}
[align="left"] { text-align: left; }
[align="right"] { text-align: right; }
[align="center"] { text-align: center; }
[align="justify"] { text-align: justify; }
pre { white-space: pre-wrap !important; }
img, svg, video { max-width: 100%; }
${font}
${colors}
`;
}

/** Atribut `<foliate-paginator>` (README foliate-js, "The Paginator"). */
export function paginatorAttributes(settings: ReaderSettings): Record<string, string> {
  return {
    flow: settings.flow,
    gap: GAPS[settings.margin],
    // Lebih tinggi dari bilah alat, supaya baris pertama tidak tertutup (T8).
    margin: '60px',
    'max-inline-size': '720px',
    'max-column-count': '2',
  };
}

// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Menjaga 09 §9: kontras teks minimal WCAG AA (4,5:1) di tema terang dan gelap.
const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');

function tokens(selector: ':root' | '.dark'): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  const block = css.slice(start, css.indexOf('}', start));
  const map = new Map<string, string>();
  for (const m of block.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) {
    if (m[1] && m[2]) map.set(m[1], m[2]);
  }
  return map;
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

// Pasangan [teks, latar] yang benar-benar dipakai komponen.
const pairs: Array<[string, string]> = [
  ['foreground', 'background'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'card'], // keterangan di kartu
  ['muted-foreground', 'secondary'],
  ['foreground', 'card'],
  ['primary-foreground', 'primary'], // label tombol utama
  ['primary', 'background'],
  ['accent-foreground', 'accent'], // yang terpilih: menu PC, pilihan, lencana
  ['muted-foreground', 'accent'],
  ['secondary-foreground', 'secondary'],
  ['destructive-foreground', 'destructive'],
  ['destructive', 'background'], // "Terlambat", "Lewat 32 mnt"
  ['destructive', 'card'],
  // Biru langit sebagai teks "sekarang".
  ['sky', 'background'],
  ['sky', 'card'],
  ['sky', 'sky-soft'], // label di atas sorotan langit muda
  ['sky-foreground', 'sky'],
  ['foreground', 'sky-soft'],
  // Nama aplikasi dan semboyannya di atas langit halaman masuk.
  ['foreground', 'art-sky'],
  // Panel langit (gaya-desain §5).
  ['ink-panel-foreground', 'ink-panel'],
  ['ink-panel-muted', 'ink-panel'],
  ['ink-panel-sky', 'ink-panel'],
  ['ink-panel-over', 'ink-panel'],
  ['ink-panel-action-foreground', 'ink-panel-action'],
  ['ink-panel-action', 'ink-panel'], // tautan di panel
];

describe.each([':root', '.dark'] as const)('kontras token %s', (selector) => {
  const t = tokens(selector);
  it.each(pairs)('%s di atas %s minimal 4,5:1', (fg, bg) => {
    const a = t.get(fg);
    const b = t.get(bg);
    expect(a, `token --${fg} tidak ada`).toBeDefined();
    expect(b, `token --${bg} tidak ada`).toBeDefined();
    expect(contrast(a ?? '', b ?? '')).toBeGreaterThanOrEqual(4.5);
  });
});

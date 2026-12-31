/**
 * Membuat ulang gambar landing page: `node apps/app/brand/landing/generate.js`.
 * Goresannya dihitung sekali di sini (rough.js, ikut terpasang bersama Excalidraw), jadi pengunjung
 * hanya mengunduh hasilnya, bukan alat gambarnya. Gambar fitur dan pondoknya dibaca dari
 * `src/shared/pictures`, supaya sama dengan yang ada di dalam aplikasi: jalankan lagi bila berubah.
 */
import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
// TypeScript dipasang di akar repo, bukan di aplikasi ini.
const ts = createRequire(new URL('../../../../package.json', import.meta.url))('typescript');
const rough = createRequire(require.resolve('@excalidraw/excalidraw')).resolve(
  'roughjs/bundled/rough.js',
);
const here = (path) => new URL(path, import.meta.url);
const target = (name) => here(`../../src/features/landing/assets/${name}`);

/** Menjalankan komponen gambar (TSX tanpa state) langsung dari berkasnya. */
const loaded = new Map();
function load(url) {
  const known = loaded.get(url.href);
  if (known) return known.exports;
  const module = { exports: {} };
  loaded.set(url.href, module);
  const { outputText } = ts.transpileModule(readFileSync(url, 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const use = (name) => {
    if (name.startsWith('.')) return load(new URL(`${name}.tsx`, url));
    if (name === '@lazy-breaker/ui') return { cn: (...all) => all.filter(Boolean).join(' ') };
    return require(name);
  };
  new Function('require', 'module', 'exports', outputText)(use, module, module.exports);
  return module.exports;
}

const picture = (name, props) =>
  renderToStaticMarkup(
    createElement(load(here(`../../src/shared/pictures/${name}.tsx`))[name], props),
  );

/** Tanah di luar lebar gambar pondok, supaya bukitnya memenuhi layar selebar apa pun. */
const WIDE = [
  [
    'M0 420C90 330 190 350 280 380S520 300 720 390V620H0Z',
    'M-1700 440C-1400 380 -1200 500 -900 430S-500 470 -200 430 190 350 280 380 520 300 720 390 1000 430 1200 400 1500 440 1700 400V640H-1700Z',
  ],
  [
    'M0 470C160 420 560 420 720 470V620H0Z',
    'M-1700 520C-1300 480 -800 540 -400 520S-100 500 0 470C160 420 560 420 720 470S1000 520 1200 480 1500 520 1700 490V640H-1700Z',
  ],
];

const pictures = {
  // Garis kuning = kemajuan hari pengguna; di landing jalannya polos.
  trail: picture('TrailPicture').replace(/<path[^>]*stroke-art-sun[^>]*><\/path>/, ''),
  tent: picture('TentPicture'),
  savings: picture('SavingsPicture'),
  alarm: picture('AlarmPicture'),
  book: picture('BookPicture'),
  hourglass: picture('HourglassPicture'),
  padlock: picture('PadlockPicture'),
  cabin: WIDE.reduce(
    (svg, [from, to]) => {
      if (!svg.includes(from)) throw new Error('bukit di CabinScene berubah; perbarui WIDE');
      return svg.replace(from, to);
    },
    picture('CabinScene', { door: 'open' }),
  ),
};

// Nilai pertama tiap warna = tema terang; landing selalu terang.
const theme = await readFile(here('../../../../packages/ui/src/styles/theme.css'), 'utf8');
const colors = {};
for (const [, name, value] of theme.matchAll(/--((?:art|jar)-[\w-]+): ([^;]+);/g))
  colors[name] ??= value;

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  const html = await readFile(here('./art.html'), 'utf8');
  const script = await readFile(rough, 'utf8');
  await page.setContent(
    html.replace(
      '<script src="rough.js"></script>',
      () =>
        `<script>${script}</script><script>window.app = ${JSON.stringify({ colors, pictures })}</script>`,
    ),
  );
  const { art, images } = await page.evaluate(() => ({ art: window.art, images: window.images }));
  await writeFile(target('art.json'), `${JSON.stringify(art)}\n`);
  for (const [name, url] of Object.entries(images)) {
    await writeFile(target(name), Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}

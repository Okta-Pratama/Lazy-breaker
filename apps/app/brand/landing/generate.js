/**
 * Membuat ulang gambar landing page: `node apps/app/brand/landing/generate.js`.
 * Goresannya dihitung sekali di sini (rough.js, ikut terpasang bersama Excalidraw), jadi pengunjung
 * hanya mengunduh hasilnya, bukan alat gambarnya.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';

const require = createRequire(import.meta.url);
const rough = createRequire(require.resolve('@excalidraw/excalidraw')).resolve(
  'roughjs/bundled/rough.js',
);
const here = (path) => new URL(path, import.meta.url);
const target = (name) => here(`../../src/features/landing/assets/${name}`);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  const html = await readFile(here('./art.html'), 'utf8');
  const script = await readFile(rough, 'utf8');
  await page.setContent(
    html.replace('<script src="rough.js"></script>', () => `<script>${script}</script>`),
  );
  const { art, images } = await page.evaluate(() => ({ art: window.art, images: window.images }));
  await writeFile(target('art.json'), `${JSON.stringify(art)}\n`);
  for (const [name, url] of Object.entries(images)) {
    await writeFile(target(name), Buffer.from(url.split(',')[1], 'base64'));
  }
} finally {
  await browser.close();
}

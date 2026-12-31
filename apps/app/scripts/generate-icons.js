/**
 * Membuat semua ikon aplikasi dari satu sumber: `brand/logo-horizontal.svg`.
 * Jalankan `pnpm --filter @lazy-breaker/app icons` setiap kali logonya berubah.
 *
 * Hasil: favicon web, ikon & splash Android, ikon Windows (lewat `tauri icon`).
 * Komponen `src/shared/Logo.tsx` menyalin path yang sama dan diperbarui manual.
 */
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const res = join(app, 'android/app/src/main/res');
// Simbol dan tulisan putih di atas biru (About #270); warna di berkas aslinya tidak diubah.
const BLUE = '#2a6aa3';

const source = readFileSync(join(app, 'brand/logo-horizontal.svg'), 'utf8');
const paths = source
  .match(/<path [^>]*\/>/g)
  ?.map((path) => path.replace(/fill="[^"]*"/, 'fill="#ffffff"'));
if (paths?.length !== 3) throw new Error('Logo harus berisi 3 path: badan, aksen, tulisan.');
// Garis tepi 1 menutup sela tipis di sambungan kedua bagian simbolnya.
const mark = `<g stroke="#ffffff">${paths.slice(0, 2).join('')}</g>`;
// Kotak batas simbol dan logo lengkap di koordinat berkas asli.
const MARK = { x: 44.15, y: 38.39, w: 100.62, h: 87.22, body: mark };
const FULL = { x: 44.15, y: 38.39, w: 486.59, h: 87.22, body: mark + paths[2] };

/** Seni di tengah kanvas; `ratio` = lebar seni dibanding sisi terpendek kanvas. */
function compose(width, height, ratio, art, background = '') {
  const scale = (Math.min(width, height) * ratio) / art.w;
  const dx = width / 2 - (art.x + art.w / 2) * scale;
  const dy = height / 2 - (art.y + art.h / 2) * scale;
  const place = `translate(${dx.toFixed(3)} ${dy.toFixed(3)}) scale(${scale.toFixed(5)})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${background}<g transform="${place}">${art.body}</g></svg>`;
}
const circle = (size) =>
  `<circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="${BLUE}"/>`;

const browser = await chromium.launch();
const page = await browser.newPage();
async function png(file, width, height, svg) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`);
  await page.screenshot({ path: file, omitBackground: true });
}

// Web
const favicon = compose(64, 64, 0.62, MARK, circle(64)).replace(' width="64" height="64"', '');
writeFileSync(join(app, 'public/favicon.svg'), `${favicon}\n`);
const icons = join(app, 'public/icons');
mkdirSync(icons, { recursive: true });
const square = (size) => `<rect width="${size}" height="${size}" fill="${BLUE}"/>`;
for (const size of [192, 512]) {
  await png(
    join(icons, `icon-${size}.png`),
    size,
    size,
    compose(size, size, 0.62, MARK, circle(size)),
  );
}
// Maskable & iOS dipotong sistem: latar penuh, simbol di dalam lingkaran aman 80%.
await png(join(icons, 'maskable-512.png'), 512, 512, compose(512, 512, 0.5, MARK, square(512)));
await png(join(icons, 'apple-touch-icon.png'), 180, 180, compose(180, 180, 0.6, MARK, square(180)));

// Android: ikon lama (persegi & bulat) serta lapisan depan ikon adaptif. Kanvas adaptif 108dp,
// hanya lingkaran 66dp di tengah yang dijamin terlihat, jadi simbolnya dibuat 46% lebar.
const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [name, factor] of Object.entries(densities)) {
  const dir = join(res, `mipmap-${name}`);
  const legacy = 48 * factor;
  const adaptive = 108 * factor;
  await png(
    join(dir, 'ic_launcher.png'),
    legacy,
    legacy,
    compose(legacy, legacy, 0.62, MARK, circle(legacy)),
  );
  await png(
    join(dir, 'ic_launcher_round.png'),
    legacy,
    legacy,
    compose(legacy, legacy, 0.62, MARK, circle(legacy)),
  );
  await png(
    join(dir, 'ic_launcher_foreground.png'),
    adaptive,
    adaptive,
    compose(adaptive, adaptive, 0.46, MARK),
  );
}

// Android: splash. Ukuran mengikuti berkas yang sudah ada di tiap folder.
for (const dir of readdirSync(res).filter((name) => /^drawable(-(land|port)-.+)?$/.test(name))) {
  const file = join(res, dir, 'splash.png');
  const header = readFileSync(file);
  const [width, height] = [header.readUInt32BE(16), header.readUInt32BE(20)];
  const background = `<rect width="${width}" height="${height}" fill="${BLUE}"/>`;
  await png(file, width, height, compose(width, height, 0.6, FULL, background));
}

// Windows: `tauri icon` juga membuat folder android/ios; ambil hanya berkas yang memang dipakai.
const temp = mkdtempSync(join(tmpdir(), 'lazy-breaker-icons-'));
await png(join(temp, 'source.png'), 1024, 1024, compose(1024, 1024, 0.62, MARK, circle(1024)));
await browser.close();
const output = join(temp, 'icons');
execFileSync('pnpm', ['exec', 'tauri', 'icon', join(temp, 'source.png'), '-o', output], {
  cwd: app,
  stdio: 'ignore',
});
const windows = join(app, 'src-tauri/icons');
for (const name of readdirSync(windows)) copyFileSync(join(output, name), join(windows, name));
rmSync(temp, { recursive: true });

console.log('Ikon web, Android, dan Windows diperbarui.');

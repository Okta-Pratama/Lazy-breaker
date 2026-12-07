import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize, relative as relativePath, sep } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Menyajikan (dev) & menyalin (build) aset runtime dari sebuah paket npm ke `/{prefix}/`
 * tanpa dependensi tambahan (mis. vite-plugin-static-copy). Aset ini wajib ikut dibundel
 * supaya tetap tersedia saat offline di Android/Windows.
 */
interface PackageAssetsOptions {
  name: string;
  /** Folder URL hasil, mis. `pdfjs` → `/pdfjs/...`. */
  prefix: string;
  /** Folder di dalam paket, relatif ke `package.json`-nya. */
  root: (packageRoot: string) => string;
  packageName: string;
  /** Sub-folder (dari `root`) yang disalin; folder lain tidak pernah disajikan. */
  dirs: readonly string[];
  /** Path relatif (pakai `/`) yang tidak disalin. */
  skip?: RegExp;
}

const MIME: Record<string, string> = {
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.js': 'text/javascript',
  '.icc': 'application/vnd.iccprofile',
};

/** Folder paket. Paket yang `exports`-nya tidak membuka `package.json` dicari dari entry utama. */
function packageRoot(name: string): string {
  const require = createRequire(import.meta.url);
  try {
    return dirname(require.resolve(`${name}/package.json`));
  } catch {
    let dir = dirname(require.resolve(name));
    while (!existsSync(join(dir, 'package.json'))) {
      const parent = dirname(dir);
      if (parent === dir) throw new Error(`package.json ${name} tidak ditemukan`);
      dir = parent;
    }
    return dir;
  }
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

function packageAssets(options: PackageAssetsOptions): Plugin {
  const root = options.root(packageRoot(options.packageName));
  const allowed = (rel: string) =>
    options.dirs.includes(rel.split('/')[0] ?? '') && !(options.skip?.test(rel) ?? false);
  let base = '/';
  return {
    name: options.name,
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      const prefix = `${base}${options.prefix}/`;
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if (!url?.startsWith(prefix)) {
          next();
          return;
        }
        let rel: string;
        try {
          rel = normalize(decodeURIComponent(url.slice(prefix.length)))
            .split(sep)
            .join('/');
        } catch {
          // URL rusak (mis. `%E0`): biarkan Vite yang menjawab, jangan membuat server error.
          next();
          return;
        }
        // Hanya folder yang diizinkan; tolak `..` agar tidak bisa membaca file lain.
        if (!allowed(rel) || rel.includes('..')) {
          next();
          return;
        }
        const file = join(root, rel);
        try {
          if (!statSync(file).isFile()) throw new Error('bukan file');
        } catch {
          next();
          return;
        }
        res.setHeader('Content-Type', MIME[extname(file)] ?? 'application/octet-stream');
        createReadStream(file).pipe(res);
      });
    },
    generateBundle() {
      for (const dir of options.dirs) {
        for (const file of walk(join(root, dir))) {
          const rel = relativePath(root, file).split(sep).join('/');
          if (!allowed(rel)) continue;
          this.emitFile({
            type: 'asset',
            fileName: `${options.prefix}/${rel}`,
            source: readFileSync(file),
          });
        }
      }
    },
  };
}

/**
 * pdf.js: font CJK, font standar, dekoder JPEG2000/JBIG2, profil warna. QuickJS hanya untuk
 * JavaScript di dalam PDF (form interaktif); reader tidak menjalankannya.
 */
export const pdfjsAssets = () =>
  packageAssets({
    name: 'lazy-breaker:pdfjs-assets',
    prefix: 'pdfjs',
    packageName: 'pdfjs-dist',
    root: (pkg) => pkg,
    dirs: ['cmaps', 'standard_fonts', 'wasm', 'iccs'],
    skip: /\/(quickjs|LICENSE_PDFJS_QUICKJS|LICENSE_QUICKJS)[^/]*$/,
  });

/**
 * Font Excalidraw (06 §2): tanpa ini font diambil dari CDN dan gagal saat offline. Xiaolai
 * (font CJK, ±13 MB) tidak disalin; teks CJK tetap memakai CDN bila online.
 */
export const excalidrawAssets = () =>
  packageAssets({
    name: 'lazy-breaker:excalidraw-assets',
    prefix: 'excalidraw-assets',
    packageName: '@excalidraw/excalidraw',
    root: (pkg) => join(pkg, 'dist', 'prod'),
    dirs: ['fonts'],
    skip: /^fonts\/Xiaolai\//,
  });

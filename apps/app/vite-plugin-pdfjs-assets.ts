import { createReadStream, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize, sep } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Menyajikan & menyalin aset runtime pdf.js ke `/pdfjs/` tanpa dependensi tambahan
 * (mis. vite-plugin-static-copy). Aset ini wajib ikut dibundel supaya PDF ber-font CJK,
 * font standar, gambar JPEG2000/JBIG2, dan profil warna tetap terbaca saat offline.
 */
const DIRS = ['cmaps', 'standard_fonts', 'wasm', 'iccs'] as const;
// QuickJS hanya untuk JavaScript di dalam PDF (form interaktif); reader tidak menjalankannya.
const SKIP = /^quickjs|^LICENSE_PDFJS_QUICKJS|^LICENSE_QUICKJS/;

const MIME: Record<string, string> = {
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
  '.js': 'text/javascript',
  '.icc': 'application/vnd.iccprofile',
};

function pdfjsRoot(): string {
  const require = createRequire(import.meta.url);
  return dirname(require.resolve('pdfjs-dist/package.json'));
}

function listAssets(root: string): { dir: string; name: string }[] {
  return DIRS.flatMap((dir) =>
    readdirSync(join(root, dir))
      .filter((name) => !SKIP.test(name) && statSync(join(root, dir, name)).isFile())
      .map((name) => ({ dir, name })),
  );
}

export function pdfjsAssets(): Plugin {
  const root = pdfjsRoot();
  let base = '/';
  return {
    name: 'lazy-breaker:pdfjs-assets',
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      const prefix = `${base}pdfjs/`;
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0];
        if (!url?.startsWith(prefix)) {
          next();
          return;
        }
        let relative: string;
        try {
          relative = normalize(decodeURIComponent(url.slice(prefix.length)));
        } catch {
          // URL rusak (mis. `%E0`): biarkan Vite yang menjawab, jangan membuat server error.
          next();
          return;
        }
        const [dir] = relative.split(sep);
        // Hanya folder yang diizinkan; tolak `..` agar tidak bisa membaca file lain.
        if (!DIRS.includes(dir as (typeof DIRS)[number]) || relative.includes('..')) {
          next();
          return;
        }
        const file = join(root, relative);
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
      for (const { dir, name } of listAssets(root)) {
        this.emitFile({
          type: 'asset',
          fileName: `pdfjs/${dir}/${name}`,
          source: readFileSync(join(root, dir, name)),
        });
      }
    },
  };
}

/**
 * Bundle logika Edge Function (packages/core/src/coach dan /assistant + Zod) menjadi satu file ESM
 * per fungsi. Core memakai import tanpa ekstensi (gaya bundler) yang tidak bisa dibaca Deno
 * langsung, jadi dibundel; fungsinya cukup `import ... from '../_shared/coach-core.js'`.
 * Modulnya dipilih lewat `--mode coach` atau `--mode assistant`.
 */
import { basename, dirname, join } from 'node:path';
import { defineConfig } from 'vite';
import { bundleBanner, CORE_SRC, coachSourceHash, FUNCTION_BUNDLES } from './coach-bundle-hash';

export default defineConfig(({ mode }) => {
  const module = mode === 'assistant' ? 'assistant' : 'coach';
  const output = FUNCTION_BUNDLES[module];
  return {
    publicDir: false,
    build: {
      target: 'es2022',
      outDir: dirname(output),
      emptyOutDir: false,
      minify: false,
      copyPublicDir: false,
      lib: {
        entry: join(CORE_SRC, module, 'index.ts'),
        formats: ['es'],
        fileName: () => basename(output),
      },
      rollupOptions: { output: { banner: bundleBanner(module, coachSourceHash()) } },
    },
  };
});

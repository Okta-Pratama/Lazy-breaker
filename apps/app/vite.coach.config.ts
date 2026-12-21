/**
 * Bundle logika AI Coach (packages/core/src/coach + Zod) menjadi satu file ESM untuk Edge Function
 * Deno `coach-weekly`. Core memakai import tanpa ekstensi (gaya bundler) yang tidak bisa dibaca Deno
 * langsung, jadi dibundel; Edge Function cukup `import ... from '../_shared/coach-core.js'`.
 */
import { dirname, join } from 'node:path';
import { defineConfig } from 'vite';
import { bundleBanner, COACH_BUNDLE, CORE_SRC, coachSourceHash } from './coach-bundle-hash';

export default defineConfig({
  publicDir: false,
  build: {
    target: 'es2022',
    outDir: dirname(COACH_BUNDLE),
    emptyOutDir: false,
    minify: false,
    copyPublicDir: false,
    lib: {
      entry: join(CORE_SRC, 'coach/index.ts'),
      formats: ['es'],
      fileName: () => 'coach-core.js',
    },
    rollupOptions: { output: { banner: bundleBanner(coachSourceHash()) } },
  },
});

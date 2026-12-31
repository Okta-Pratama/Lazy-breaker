/**
 * Sidik jari sumber `packages/core/src` untuk bundle core di Edge Function (Saran mingguan dan
 * Asisten). Bundle menyimpan
 * hash ini di baris keduanya; tes `coach-bundle.test.ts` gagal bila core berubah tetapi
 * `pnpm coach:bundle` lupa dijalankan (mirip memastikan `npm run build` sudah di-commit).
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

// Relatif ke folder apps/app (cwd skrip pnpm & Vitest); import.meta.url diubah Vitest jadi /@fs/.
const ROOT = resolve(process.cwd(), '../..');
export const CORE_SRC = join(ROOT, 'packages/core/src');
/** Folder di `core/src` yang dipakai Edge Function → berkas hasil bundelnya. */
export const FUNCTION_BUNDLES = {
  coach: join(ROOT, 'supabase/functions/_shared/coach-core.js'),
  assistant: join(ROOT, 'supabase/functions/_shared/assistant-core.js'),
} as const;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    if (!entry.name.endsWith('.ts') || entry.name.endsWith('.test.ts')) return [];
    return entry.name === 'test-helpers.ts' ? [] : [path];
  });
}

export function coachSourceHash(): string {
  const hash = createHash('sha256');
  for (const path of sources(CORE_SRC).sort()) {
    hash.update(relative(CORE_SRC, path)).update('\0').update(readFileSync(path)).update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

export const bundleBanner = (module: keyof typeof FUNCTION_BUNDLES, hash: string) =>
  `// @generated oleh \`pnpm coach:bundle\` dari packages/core/src/${module}. Jangan diedit.\n// source-hash: ${hash}`;

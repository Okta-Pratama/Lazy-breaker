// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

/**
 * Aturan lapisan 01-arsitektur §2 hanya berarti jika ESLint benar-benar menangkap pelanggarannya.
 * Tes ini melint potongan kode palsu seolah-olah berada di file nyata (tidak ada yang ditulis ke disk).
 */
const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));
const eslint = new ESLint({ cwd: repoRoot });

const LAYER_RULES = new Set(['no-restricted-imports', 'no-restricted-syntax']);

async function layerViolations(filePath: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: repoRoot + filePath });
  return (result?.messages ?? [])
    .filter((m) => m.ruleId !== null && LAYER_RULES.has(m.ruleId))
    .map((m) => m.message);
}

describe('aturan lapisan ESLint', { timeout: 60_000 }, () => {
  it('menolak file di akar fitur yang menembus fitur lain lewat ../', async () => {
    const v = await layerViolations(
      'apps/app/src/features/schedule/index.ts',
      "export { Component } from '../today/routes/TodayPage';\n",
    );
    expect(v).not.toHaveLength(0);
  });

  it('mengizinkan fitur memakai fitur lain lewat index.ts-nya', async () => {
    const v = await layerViolations(
      'apps/app/src/features/schedule/index.ts',
      "export { todayRoutes } from '@/features/today';\n",
    );
    expect(v).toHaveLength(0);
  });

  it('menolak import dinamis @capacitor di fitur', async () => {
    const v = await layerViolations(
      'apps/app/src/features/today/routes/TodayPage.tsx',
      "export const load = () => import('@capacitor/core');\n",
    );
    expect(v).not.toHaveLength(0);
  });

  it('menolak @tauri-apps di folder shared dan app (bukan hanya features)', async () => {
    const shared = await layerViolations(
      'apps/app/src/shared/Page.tsx',
      "import { isTauri } from '@tauri-apps/api/core';\nexport const t = isTauri;\n",
    );
    const app = await layerViolations(
      'apps/app/src/app/router.tsx',
      "import { Capacitor } from '@capacitor/core';\nexport const c = Capacitor;\n",
    );
    expect(shared).not.toHaveLength(0);
    expect(app).not.toHaveLength(0);
  });

  it('menolak globalThis.Date.now() dan new globalThis.Date() di core', async () => {
    const v = await layerViolations(
      'packages/core/src/time/local-day.ts',
      'export const a = (): number => globalThis.Date.now();\nexport const b = (): Date => new globalThis.Date();\n',
    );
    expect(v).toHaveLength(2);
  });
});

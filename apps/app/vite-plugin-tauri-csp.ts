import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

type CspMap = Record<string, string | string[]>;

/** `app.security.csp` dari tauri.conf.json → string kebijakan. */
export function readTauriCsp(configPath: string): CspMap {
  const config = JSON.parse(readFileSync(configPath, 'utf8')) as {
    app?: { security?: { csp?: CspMap | string | null } };
  };
  const csp = config.app?.security?.csp;
  if (!csp || typeof csp === 'string') throw new Error('csp di tauri.conf.json harus berupa objek');
  return csp;
}

export function cspToString(csp: CspMap, extra: Partial<Record<string, string>> = {}): string {
  return Object.entries(csp)
    .map(([directive, value]) => {
      const sources = Array.isArray(value) ? value.join(' ') : value;
      const more = extra[directive];
      return `${directive} ${more ? `${sources} ${more}` : sources}`;
    })
    .join('; ');
}

/** Hash `sha256-…` setiap `<script>` inline, seperti yang ditambahkan Tauri ke script-src. */
export function inlineScriptHashes(html: string): string[] {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .map((match) => match[1] ?? '')
    .filter((body) => body.trim() !== '')
    .map((body) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`);
}

/**
 * Hanya untuk `pnpm test:e2e:csp`: suntikkan CSP produksi Tauri sebagai `<meta>` ke build web,
 * supaya alur E2E (auth, sync, Workspace, Buku) membuktikan CSP tidak merusak fitur. Origin
 * Supabase lokal ditambahkan karena E2E memakai Docker, bukan project cloud.
 */
export function tauriCspCheck(options: {
  enabled: boolean;
  configPath: string;
  supabaseUrl?: string;
}): Plugin {
  return {
    name: 'lazy-breaker-tauri-csp-check',
    apply: 'build',
    transformIndexHtml(html) {
      if (!options.enabled) return html;
      const origin = options.supabaseUrl ? new URL(options.supabaseUrl).origin : '';
      const ws = origin.replace(/^http/, 'ws');
      const policy = cspToString(readTauriCsp(options.configPath), {
        // Tauri menghitung hash script inline di index.html (dangerousDisableAssetCspModification
        // hanya mematikannya untuk style-src), jadi cek ini melakukan hal yang sama.
        'script-src': inlineScriptHashes(html).join(' ') || undefined,
        'connect-src': origin ? `${origin} ${ws}` : undefined,
        'img-src': origin || undefined,
      });
      const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
      return html.replace('<head>', `<head>\n    ${meta}`);
    },
  };
}

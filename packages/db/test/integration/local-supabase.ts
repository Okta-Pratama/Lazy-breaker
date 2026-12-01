import { execFileSync } from 'node:child_process';

export interface LocalSupabase {
  url: string;
  anonKey: string;
  /** Hanya untuk membuat pengguna uji di database LOKAL. Tidak pernah dipakai aplikasi. */
  serviceKey: string;
}

/** Baca URL & kunci Supabase lokal dari `supabase status`; null jika tidak berjalan. */
export function readLocalSupabase(): LocalSupabase | null {
  let out: string;
  try {
    out = execFileSync('pnpm', ['exec', 'supabase', 'status', '-o', 'env'], {
      cwd: new URL('../../../../', import.meta.url),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      shell: process.platform === 'win32',
      timeout: 60_000,
    });
  } catch {
    return null;
  }
  const env = Object.fromEntries(
    out
      .split(/\r?\n/)
      .map((line) => /^([A-Z_]+)="?(.*?)"?$/.exec(line))
      .filter((m): m is RegExpExecArray => m !== null)
      .map((m) => [m[1], m[2]]),
  ) as Record<string, string | undefined>;
  const url = env.API_URL;
  const anonKey = env.PUBLISHABLE_KEY ?? env.ANON_KEY;
  const serviceKey = env.SECRET_KEY ?? env.SERVICE_ROLE_KEY;
  return url && anonKey && serviceKey ? { url, anonKey, serviceKey } : null;
}

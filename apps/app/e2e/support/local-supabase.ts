import { execFileSync } from 'node:child_process';

export interface LocalSupabase {
  url: string;
  anonKey: string;
  /** Hanya untuk menyiapkan & membersihkan data uji di database LOKAL. Tidak pernah ke aplikasi. */
  serviceKey: string;
  mailpitUrl: string;
}

/**
 * URL & kunci Supabase lokal dari `supabase status`. Disimpan di `process.env` supaya config
 * Playwright yang dimuat ulang di setiap worker tidak memanggil CLI berkali-kali.
 */
export function localSupabase(): LocalSupabase {
  const cached = process.env.E2E_SUPABASE;
  if (cached) return JSON.parse(cached) as LocalSupabase;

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
    throw new Error('Supabase lokal tidak berjalan. Nyalakan Docker lalu `pnpm db:start`.');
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
  const mailpitUrl = env.MAILPIT_URL ?? env.INBUCKET_URL ?? 'http://127.0.0.1:54324';
  if (!url || !anonKey || !serviceKey) {
    throw new Error('`supabase status` tidak memberi URL/kunci lokal.');
  }
  // Service key bisa menghapus akun: jangan pernah jalan selain ke database di komputer ini.
  if (!['127.0.0.1', 'localhost'].includes(new URL(url).hostname)) {
    throw new Error(`E2E hanya untuk Supabase lokal, bukan ${new URL(url).hostname}.`);
  }
  const local: LocalSupabase = { url, anonKey, serviceKey, mailpitUrl };
  process.env.E2E_SUPABASE = JSON.stringify(local);
  return local;
}

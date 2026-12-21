import type { SecureStoragePort } from '@lazy-breaker/platform';
import { createClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string;
  /** anon / publishable key (aman di client karena RLS). JANGAN service_role / secret key. */
  anonKey: string;
  /** Penyimpanan sesi: localStorage di web, Preferences di Android, store di Windows (01 §5). */
  storage: SecureStoragePort;
}

export function createSupabaseClient(config: SupabaseConfig) {
  if (/^sb_secret_/.test(config.anonKey) || isServiceRoleJwt(config.anonKey)) {
    // Kunci rahasia di frontend = siapa pun bisa melewati semua RLS. Tolak keras.
    throw new Error('Kunci rahasia (service_role/secret) tidak boleh dipakai di aplikasi.');
  }
  return createClient(config.url, config.anonKey, {
    auth: {
      storage: {
        getItem: (key) => config.storage.get(key),
        setItem: (key, value) => config.storage.set(key, value),
        removeItem: (key) => config.storage.remove(key),
      },
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
    global: { fetch: fetchWithTimeout() },
  });
}

/** Batas waktu permintaan data/auth: lebih lama dari ini dianggap jaringan putus (sync dicoba lagi). */
export const REQUEST_TIMEOUT_MS = 30_000;
/** Edge Function (mis. Coach memanggil Claude) butuh lebih lama. */
export const FUNCTION_TIMEOUT_MS = 90_000;

/**
 * `fetch` dengan batas waktu. Tanpa ini, jaringan yang menggantung (bukan putus) membuat sync dan
 * Keluar menunggu selamanya. Storage tidak dibatasi: unggah/unduh buku bisa sampai 50 MB.
 * Saat waktu habis, fetch ditolak seperti jaringan putus, jadi PostgREST mengembalikan status 0
 * dan sync menganggapnya offline (classifyFailure).
 */
export function fetchWithTimeout(
  base: typeof fetch = (...args) => fetch(...args),
  limits: { request: number; functions: number } = {
    request: REQUEST_TIMEOUT_MS,
    functions: FUNCTION_TIMEOUT_MS,
  },
): typeof fetch {
  return (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.includes('/storage/v1/')) return base(input, init);
    const ms = url.includes('/functions/v1/') ? limits.functions : limits.request;
    const controller = new AbortController();
    const outer = init?.signal;
    const onOuterAbort = () => controller.abort(outer?.reason);
    if (outer?.aborted) controller.abort(outer.reason);
    else outer?.addEventListener('abort', onOuterAbort, { once: true });
    const timer = setTimeout(
      () => controller.abort(new DOMException('Permintaan melewati batas waktu', 'TimeoutError')),
      ms,
    );
    return base(input, { ...init, signal: controller.signal }).finally(() => {
      clearTimeout(timer);
      outer?.removeEventListener('abort', onOuterAbort);
    });
  };
}

/** Client Supabase aplikasi. Data dari server tetap divalidasi Zod sebelum dipakai. */
export type LbSupabaseClient = ReturnType<typeof createSupabaseClient>;

function isServiceRoleJwt(key: string): boolean {
  const payload = key.split('.')[1];
  if (!payload) return false;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as {
      role?: unknown;
    };
    return json.role === 'service_role';
  } catch {
    return false;
  }
}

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
  });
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

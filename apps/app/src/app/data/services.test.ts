import { createPlatform } from '@lazy-breaker/platform';
import { describe, expect, it } from 'vitest';
import { bootstrapServices } from './services';

const storage = createPlatform('web').secureStorage;
const jwt = (payload: object) =>
  ['eyJhbGciOiJIUzI1NiJ9', btoa(JSON.stringify(payload)), 'sig'].join('.');

describe('bootstrapServices', () => {
  it('env kosong → alasan "missing", tanpa melempar error', () => {
    expect(bootstrapServices({}, storage)).toEqual({ ok: false, reason: 'missing' });
  });

  it('secret key / service_role → alasan "secret_key", tanpa melempar error (bukan layar putih)', () => {
    const base = { VITE_SUPABASE_URL: 'https://abc.supabase.co' };
    expect(
      bootstrapServices(
        { ...base, VITE_SUPABASE_ANON_KEY: 'sb_secret_0123456789abcdefghij' },
        storage,
      ),
    ).toEqual({ ok: false, reason: 'secret_key' });
    expect(
      bootstrapServices(
        { ...base, VITE_SUPABASE_ANON_KEY: jwt({ role: 'service_role' }) },
        storage,
      ),
    ).toEqual({ ok: false, reason: 'secret_key' });
  });

  it('publishable key → services siap', () => {
    const result = bootstrapServices(
      {
        VITE_SUPABASE_URL: 'https://abc.supabase.co',
        VITE_SUPABASE_ANON_KEY: 'sb_publishable_0123456789abcdefghij',
      },
      storage,
    );
    expect(result.ok).toBe(true);
  });
});

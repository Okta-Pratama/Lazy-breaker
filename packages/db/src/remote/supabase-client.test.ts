import { describe, expect, it } from 'vitest';
import { createSupabaseClient } from './supabase-client';

const storage = {
  get: () => Promise.resolve(null),
  set: () => Promise.resolve(),
  remove: () => Promise.resolve(),
};
const jwt = (payload: object) =>
  ['eyJhbGciOiJIUzI1NiJ9', btoa(JSON.stringify(payload)), 'sig'].join('.');

describe('createSupabaseClient', () => {
  it('menolak secret key baru', () => {
    expect(() =>
      createSupabaseClient({ url: 'http://x.test', anonKey: 'sb_secret_abc', storage }),
    ).toThrow(/rahasia/);
  });

  it('menolak JWT service_role lama', () => {
    expect(() =>
      createSupabaseClient({
        url: 'http://x.test',
        anonKey: jwt({ role: 'service_role' }),
        storage,
      }),
    ).toThrow(/rahasia/);
  });

  it('menerima publishable key dan anon JWT', () => {
    expect(() =>
      createSupabaseClient({ url: 'http://x.test', anonKey: 'sb_publishable_abc', storage }),
    ).not.toThrow();
    expect(() =>
      createSupabaseClient({ url: 'http://x.test', anonKey: jwt({ role: 'anon' }), storage }),
    ).not.toThrow();
  });
});

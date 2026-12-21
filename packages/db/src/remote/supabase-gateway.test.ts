import { describe, expect, it } from 'vitest';
import { GatewayNetworkError } from '../sync/gateway';
import { classifyFailure } from './supabase-gateway';

describe('classifyFailure', () => {
  it('status 0 tanpa kode = jaringan putus', () => {
    expect(() =>
      classifyFailure({ status: 0, error: { message: 'TypeError: Failed to fetch' } }),
    ).toThrow(GatewayNetworkError);
  });

  it('RLS, constraint, dan data salah = permanen', () => {
    for (const code of ['42501', '23503', '23514', '23505', '22P02']) {
      expect(classifyFailure({ status: 400, error: { code, message: 'x' } })).toEqual({
        permanent: true,
        code,
      });
    }
  });

  it('tabel/kolom belum ada di cloud (migration belum dikirim) = sementara, data tetap antre', () => {
    for (const code of ['PGRST204', 'PGRST205']) {
      expect(classifyFailure({ status: 400, error: { code, message: 'x' } })).toEqual({
        permanent: false,
        code,
      });
    }
  });

  it('server sibuk, timeout, dan token kedaluwarsa = sementara', () => {
    for (const status of [500, 503, 408, 429, 401]) {
      expect(classifyFailure({ status, error: { code: '', message: 'x' } }).permanent).toBe(false);
    }
    expect(
      classifyFailure({ status: 401, error: { code: 'PGRST301', message: 'JWT expired' } }),
    ).toMatchObject({ permanent: false });
  });
});

import { describe, expect, it } from 'vitest';
import { GatewayNetworkError } from '../sync/gateway';
import { tableMeta } from '../local/table-meta';
import { classifyFailure, updatePayload } from './supabase-gateway';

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

describe('updatePayload', () => {
  it('coach_reports hanya mengirim status & saran, bukan metrik atau teks AI', () => {
    const row = {
      id: 'r1',
      user_id: 'u1',
      status: 'accepted',
      suggestions: [{ state: 'applied' }],
      summary: 'teks AI',
      metrics: { version: 1 },
      wins: [],
      model: 'claude-haiku-5-5',
      updated_at: '2026-12-22T00:00:00.000Z',
      deleted_at: null,
    };
    expect(updatePayload(row, tableMeta.coach_reports)).toEqual({
      status: 'accepted',
      suggestions: [{ state: 'applied' }],
      updated_at: '2026-12-22T00:00:00.000Z',
      deleted_at: null,
    });
  });

  it('tabel lain mengirim seluruh baris', () => {
    const row = { id: 'p1', display_name: 'Okta', timezone: 'Asia/Jakarta' };
    expect(updatePayload(row, tableMeta.profiles)).toEqual(row);
  });
});

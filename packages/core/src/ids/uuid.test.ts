import { describe, expect, it } from 'vitest';
import { deterministicId, LB_NAMESPACE, newId } from './uuid';

const random = (fill: number) => new Uint8Array(16).fill(fill);

describe('newId (UUID v7)', () => {
  it('memberi id yang sama untuk waktu dan sumber acak yang sama', () => {
    const t = Date.UTC(2026, 11, 1, 8, 0, 0);
    expect(newId(t, random(7))).toBe(newId(t, random(7)));
  });

  it('berformat UUID versi 7', () => {
    expect(newId(Date.UTC(2026, 11, 1), random(1))).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('terurut menurut waktu (perbandingan string)', () => {
    const early = newId(Date.UTC(2026, 11, 1, 8, 0, 0), random(9));
    const late = newId(Date.UTC(2026, 11, 1, 8, 0, 1), random(0));
    expect(early < late).toBe(true);
  });

  it('memakai sumber acak bawaan jika tidak diberikan, sehingga dua id berbeda', () => {
    const t = Date.UTC(2026, 11, 1);
    expect(newId(t)).not.toBe(newId(t));
  });
});

describe('deterministicId (UUID v5)', () => {
  it('stabil untuk masukan yang sama di dua pemanggilan (dua perangkat)', () => {
    expect(deterministicId(['u1', 'base', '2026-12-01'])).toBe(
      deterministicId(['u1', 'base', '2026-12-01']),
    );
  });

  it('berbeda untuk masukan berbeda', () => {
    expect(deterministicId(['u1', 'base', '2026-12-01'])).not.toBe(
      deterministicId(['u1', 'base', '2026-12-02']),
    );
  });

  it('berformat UUID versi 5', () => {
    expect(deterministicId(['reading_progress', 'u1', 'b1'])).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('menolak masukan kosong', () => {
    expect(() => deterministicId([])).toThrow();
  });

  it('memakai namespace tetap yang tidak boleh berubah', () => {
    // Mengubah namespace membuat semua id mesin lama tidak cocok lagi → data ganda.
    expect(LB_NAMESPACE).toBe('5b0c6a5e-2f43-4b8e-9c1d-7a2f6e3b8d41');
    // Nilai emas dihitung terpisah (SHA-1 RFC 4122 atas namespace + "u1:base:2026-12-01").
    expect(deterministicId(['u1', 'base', '2026-12-01'])).toBe(
      'b997368d-54a4-549b-915b-7b104b0cfdbe',
    );
  });
});

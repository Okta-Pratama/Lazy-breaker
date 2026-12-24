import { guardSettingsSchema, type RowOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { applySelection, silenceSummary } from './silence';

const t = ((key: string, o?: { names?: string; count?: number }) =>
  key === 'guard.silence.more'
    ? `${o?.names ?? ''}, dan ${String(o?.count)} lainnya`
    : (key.split('.').at(-1) ?? key)) as unknown as TFunction;
const settings = (patch: object) => guardSettingsSchema.parse({ autoSilence: patch }).autoSilence;
const events = [{ id: 'e1', title: 'Bimbingan skripsi' }] as RowOf<'events'>[];

describe('silenceSummary', () => {
  it('sampai tiga nama ditulis semua, selebihnya diringkas', () => {
    const two = settings({ categories: { kuliah: 'silent', kerja: 'vibrate' } });
    expect(silenceSummary(two, [], 'id', t)).toBe('kuliah dan kerja');
    const many = settings({ events: { e1: 'silent' } });
    expect(silenceSummary(many, events, 'id', t)).toBe('kuliah, kerja, dan 3 lainnya');
    expect(silenceSummary(settings({ categories: {} }), [], 'id', t)).toBe('empty');
  });
});

describe('applySelection', () => {
  it('suara lama dipertahankan, yang baru senyap, pengecualian tidak hilang', () => {
    const before = settings({
      categories: { kerja: 'vibrate', tidur: 'silent' },
      events: { a: 'normal', b: 'vibrate' },
    });
    expect(applySelection(before, new Set(['kerja', 'olahraga']), new Set(['c']))).toEqual({
      categories: { kerja: 'vibrate', olahraga: 'silent' },
      events: { a: 'normal', c: 'silent' },
    });
  });
});

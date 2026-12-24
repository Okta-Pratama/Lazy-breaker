import { guardSettingsSchema, type RowOf } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { applySelection, silenceChoices, silenceSummary, upcomingEvents } from './silence';

const t = ((key: string, o?: { names?: string; count?: number }) =>
  key === 'guard.silence.more'
    ? `${o?.names ?? ''}, dan ${String(o?.count)} lainnya`
    : (key.split('.').at(-1) ?? key)) as unknown as TFunction;
const settings = (patch: object) => guardSettingsSchema.parse({ autoSilence: patch }).autoSilence;
const NOW = new Date('2026-12-25T03:00:00Z');
const event = (patch: Partial<RowOf<'events'>>) =>
  ({
    id: 'e1',
    title: 'Bimbingan skripsi',
    kind: 'recurring',
    category: 'kuliah',
    rrule: 'FREQ=WEEKLY;BYDAY=FR',
    start_date: '2026-09-04',
    until_date: null,
    timezone: 'Asia/Jakarta',
    all_day: false,
    is_active: true,
    ...patch,
  }) as RowOf<'events'>;
const choice = (category: 'kuliah' | 'kerja' | 'sholat' | 'tidur') => ({ category, count: 1 });

describe('silenceChoices', () => {
  it('hanya kategori yang punya jadwal, lengkap dengan jumlahnya', () => {
    const events = [
      event({ id: 'a' }),
      event({ id: 'b', rrule: null, start_date: '2026-12-26' }),
      event({ id: 'c', category: 'kerja' }),
    ];
    expect(silenceChoices(upcomingEvents(events, NOW), 0)).toEqual([
      { category: 'kuliah', count: 2 },
      { category: 'kerja', count: 1 },
    ]);
    expect(silenceChoices([], 0)).toEqual([]);
  });

  it('sholat ikut waktu sholat yang dinyalakan', () => {
    expect(silenceChoices([], 5)).toEqual([{ category: 'sholat', count: 5 }]);
  });

  it('yang sudah lewat, mati, atau langkah rutinitas tidak dihitung', () => {
    const gone = [
      event({ rrule: null, start_date: '2026-12-24' }),
      event({ until_date: '2026-12-24' }),
      event({ is_active: false }),
      event({ kind: 'step' }),
    ];
    expect(upcomingEvents(gone, NOW)).toEqual([]);
    // Hari ini masih berlaku, menurut zona waktu jadwalnya.
    expect(upcomingEvents([event({ rrule: null, start_date: '2026-12-25' })], NOW)).toHaveLength(1);
    expect(upcomingEvents([event({ until_date: '2026-12-25' })], NOW)).toHaveLength(1);
  });

  it('sepanjang hari tidak membuat kategorinya muncul: HP memang tidak disenyapkan', () => {
    const birthday = upcomingEvents([event({ category: 'pribadi', all_day: true })], NOW);
    expect(birthday).toHaveLength(1);
    expect(silenceChoices(birthday, 0)).toEqual([]);
  });
});

describe('silenceSummary', () => {
  it('sampai tiga nama ditulis semua, selebihnya diringkas', () => {
    const two = settings({ categories: { kuliah: 'silent', kerja: 'vibrate' } });
    const all = [choice('kuliah'), choice('kerja'), choice('sholat'), choice('tidur')];
    expect(silenceSummary(two, [], all, 'id', t)).toBe('kuliah dan kerja');
    const many = settings({ events: { e1: 'silent' } });
    expect(silenceSummary(many, [event({})], all, 'id', t)).toBe('kuliah, kerja, dan 3 lainnya');
    expect(silenceSummary(settings({ categories: {} }), [], all, 'id', t)).toBe('empty');
  });

  it('kategori tanpa jadwal tidak disebut walau pilihannya tersimpan', () => {
    expect(silenceSummary(settings({}), [], [choice('kuliah')], 'id', t)).toBe('kuliah');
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

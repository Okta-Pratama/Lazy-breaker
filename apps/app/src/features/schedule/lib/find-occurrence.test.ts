import type { RowOf } from '@lazy-breaker/core';
import { describe, expect, it } from 'vitest';
import { draftToFields, newDraft } from './draft';
import { findOccurrence, firstDay } from './find-occurrence';

const ctx = { timeZone: 'Asia/Jakarta', dayStart: '04:00' };
const at = (day: string, clock: string) => new Date(`${day}T${clock}:00+07:00`);

function event(patch: Partial<RowOf<'events'>> = {}): RowOf<'events'> {
  return {
    ...draftToFields(newDraft({ day: '2026-12-07', time: '08:00' }, []), ctx.timeZone),
    id: 'e1',
    user_id: 'u',
    created_at: '',
    updated_at: '',
    deleted_at: null,
    ...patch,
  };
}
// Setiap Senin sejak 7 Desember 2026.
const weekly = { kind: 'routine', rrule: 'FREQ=WEEKLY;BYDAY=MO' } as const;
const dateOf = (row: RowOf<'events'>, now: Date, date?: string) =>
  findOccurrence(row, { events: [row], exceptions: [] }, ctx, now, date)?.date;

describe('kejadian yang dibuka', () => {
  const now = at('2026-12-26', '10:00');

  it('tanggal di alamatnya, kalau memang ada kejadiannya', () => {
    expect(dateOf(event(weekly), now, '2026-12-14')).toBe('2026-12-14');
    expect(dateOf(event(weekly), now, '2026-12-15')).toBe('2026-12-28');
  });

  it('tanpa tanggal: yang berikutnya, termasuk yang sedang berjalan', () => {
    expect(dateOf(event(weekly), now)).toBe('2026-12-28');
    expect(dateOf(event(weekly), at('2026-12-28', '08:30'))).toBe('2026-12-28');
    expect(dateOf(event(weekly), at('2026-12-28', '09:30'))).toBe('2027-01-04');
  });

  it('semua sudah lewat: yang terakhir', () => {
    expect(dateOf(event({ ...weekly, until_date: '2026-12-20' }), now)).toBe('2026-12-14');
    expect(dateOf(event(), now)).toBe('2026-12-07');
  });

  it('langkah persiapan ikut jam jadwal utamanya', () => {
    const anchor = event(weekly);
    const step = event({
      id: 's1',
      kind: 'step',
      anchor_event_id: 'e1',
      anchor_offset_minutes: -65,
    });
    const found = findOccurrence(step, { events: [anchor, step], exceptions: [] }, ctx, now);
    expect(found?.start).toEqual(at('2026-12-28', '06:55'));
  });
});

describe('hari pertama di kalender', () => {
  it('mengikuti hari yang dipilih, dan dini hari masih milik hari sebelumnya', () => {
    expect(firstDay(event({ kind: 'routine', rrule: 'FREQ=WEEKLY;BYDAY=WE' }), ctx)).toBe(
      '2026-12-09',
    );
    expect(firstDay(event({ start_time: '02:00' }), ctx)).toBe('2026-12-06');
  });
});

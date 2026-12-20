import { describe, expect, it } from 'vitest';
import { newScheduleLink, prefillFromParams } from './prefill';

describe('prefill jadwal baru', () => {
  it('tautan → isian form, bolak-balik', () => {
    const link = newScheduleLink({ title: 'Jalan sore', startTime: '16:30', durationMinutes: 30 });
    expect(link).toBe('/schedule/new?kind=routine&title=Jalan+sore&start=16%3A30&duration=30');
    const params = new URL(link, 'http://x').searchParams;
    expect(prefillFromParams(params)).toEqual({
      title: 'Jalan sore',
      startTime: '16:30',
      durationMinutes: 30,
    });
  });
  it('nilai tidak sah diabaikan', () => {
    expect(prefillFromParams(new URLSearchParams('title=%20&start=25:00&duration=9999'))).toEqual(
      {},
    );
  });
});

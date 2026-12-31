import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../schedule';
import { sleepBefore } from './sleep-span';

const sleep = (start: string, end: string, kind: Occurrence['kind'] = 'sleep') => ({
  kind,
  start: new Date(start),
  end: new Date(end),
});
const NIGHT = sleep('2026-12-30T22:30:00+07:00', '2026-12-31T05:30:00+07:00');
const at = (iso: string) => new Date(iso);

describe('sleepBefore', () => {
  it('dari jam tidur sampai alarm berbunyi, bukan sampai jadwal tidurnya habis', () => {
    expect(sleepBefore(at('2026-12-31T05:00:00+07:00'), [NIGHT])).toEqual({
      start: NIGHT.start,
      minutes: 390,
    });
  });

  it('alarm sedikit setelah jadwal tidurnya habis tetap alarm bangunnya', () => {
    expect(sleepBefore(at('2026-12-31T06:00:00+07:00'), [NIGHT])?.minutes).toBe(450);
  });

  it('alarm siang bukan alarm bangun', () => {
    expect(sleepBefore(at('2026-12-31T13:00:00+07:00'), [NIGHT])).toBeNull();
  });

  it('alarm tidak lama setelah jam tidur juga bukan', () => {
    expect(sleepBefore(at('2026-12-30T22:45:00+07:00'), [NIGHT])).toBeNull();
  });

  it('jadwal lain diabaikan, dan yang dipakai tidur terakhir sebelum alarm', () => {
    const nap = sleep('2026-12-31T01:00:00+07:00', '2026-12-31T05:00:00+07:00');
    const work = sleep('2026-12-31T02:00:00+07:00', '2026-12-31T05:00:00+07:00', 'once');
    expect(sleepBefore(at('2026-12-31T05:00:00+07:00'), [NIGHT, nap, work])?.minutes).toBe(240);
    expect(sleepBefore(at('2026-12-31T05:00:00+07:00'), [work])).toBeNull();
  });

  it('tidur 12 jam atau lebih tidak bisa digambar di muka jam', () => {
    const long = sleep('2026-12-30T16:00:00+07:00', '2026-12-31T05:00:00+07:00');
    expect(sleepBefore(at('2026-12-31T05:00:00+07:00'), [long])).toBeNull();
  });
});

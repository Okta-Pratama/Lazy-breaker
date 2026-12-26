import { describe, expect, it } from 'vitest';
import { defaultUserSettings, type RowOf } from '../schemas';
import { computePrayerOccurrences, expandOccurrences, type Occurrence } from '../schedule';
import { makeEvent } from '../schedule/test-helpers';
import {
  fallbackClock,
  isAlarmPast,
  nextOnceDate,
  resolveAlarmTimes,
  switchAlarm,
} from './alarm-times';
import { makeAlarm } from './test-helpers';

const TZ = 'Asia/Jakarta';
// Senin 7 Des 2026, 21:00 WIB.
const NOW = new Date('2026-12-07T14:00:00Z');
const ctx = (occurrences: readonly Occurrence[] = []) => ({
  now: NOW,
  horizonDays: 7,
  timeZone: TZ,
  occurrences,
});
const iso = (dates: readonly Date[]) => dates.map((d) => d.toISOString());

describe('resolveAlarmTimes: fixed', () => {
  it('berulang Senin–Jumat 05:00 selama 7 hari ke depan', () => {
    const alarm = makeAlarm({ alarm_time: '05:00:00', repeat_days: [1, 2, 3, 4, 5] });
    // Selasa 8 … Jumat 11, lalu Senin 14 (05:00 WIB = 22:00Z hari sebelumnya).
    expect(iso(resolveAlarmTimes(alarm, ctx()))).toEqual([
      '2026-12-07T22:00:00.000Z',
      '2026-12-08T22:00:00.000Z',
      '2026-12-09T22:00:00.000Z',
      '2026-12-10T22:00:00.000Z',
      '2026-12-13T22:00:00.000Z',
    ]);
  });

  it('jam yang sudah lewat hari ini tidak ikut', () => {
    const alarm = makeAlarm({ alarm_time: '20:00', repeat_days: [1] });
    // Senin 20:00 sudah lewat (sekarang 21:00), Senin berikutnya 14 Des.
    expect(iso(resolveAlarmTimes(alarm, ctx()))).toEqual(['2026-12-14T13:00:00.000Z']);
  });

  it('sekali pada once_date; di luar horizon atau lewat = kosong', () => {
    expect(
      iso(resolveAlarmTimes(makeAlarm({ alarm_time: '04:30', once_date: '2026-12-09' }), ctx())),
    ).toEqual(['2026-12-08T21:30:00.000Z']);
    expect(
      resolveAlarmTimes(makeAlarm({ alarm_time: '04:30', once_date: '2026-12-20' }), ctx()),
    ).toEqual([]);
    expect(
      resolveAlarmTimes(makeAlarm({ alarm_time: '04:30', once_date: '2026-12-07' }), ctx()),
    ).toEqual([]);
  });

  it('nonaktif, terhapus, atau tanpa hari & tanggal = kosong', () => {
    const base = { alarm_time: '05:00', repeat_days: [1, 2, 3] };
    expect(resolveAlarmTimes(makeAlarm({ ...base, is_enabled: false }), ctx())).toEqual([]);
    expect(
      resolveAlarmTimes(makeAlarm({ ...base, deleted_at: '2026-12-01T00:00:00Z' }), ctx()),
    ).toEqual([]);
    expect(resolveAlarmTimes(makeAlarm({ alarm_time: '05:00' }), ctx())).toEqual([]);
  });

  it('memakai zona waktu pengguna, bukan zona mesin', () => {
    const alarm = makeAlarm({ alarm_time: '05:00', once_date: '2026-12-09' });
    const times = resolveAlarmTimes(alarm, { ...ctx(), timeZone: 'Asia/Makassar' });
    expect(iso(times)).toEqual(['2026-12-08T21:00:00.000Z']);
  });
});

describe('resolveAlarmTimes: linked_event', () => {
  const range = { start: NOW, end: new Date('2026-12-15T00:00:00Z') };

  it('akhir event tidur + offset', () => {
    // Tidur 22:00–04:30 setiap hari.
    const sleep = makeEvent({
      kind: 'sleep',
      start_date: '2026-12-01',
      start_time: '22:00',
      duration_minutes: 390,
      rrule: 'FREQ=DAILY',
    });
    const occ = expandOccurrences([sleep], [], range);
    const alarm = makeAlarm({
      time_mode: 'linked_event',
      alarm_time: null,
      linked_event_id: sleep.id,
      linked_anchor: 'end',
      offset_minutes: -5,
    });
    const times = resolveAlarmTimes(alarm, ctx(occ));
    // Tidur Senin malam berakhir Selasa 04:30 → 04:25 WIB = 21:25Z Senin.
    expect(times[0]?.toISOString()).toBe('2026-12-07T21:25:00.000Z');
    expect(times).toHaveLength(7);
  });

  it('awal langkah pertama Rangkaian Rutinitas (langkah = event dengan id sendiri)', () => {
    const anchor = makeEvent({
      kind: 'routine',
      start_date: '2026-12-01',
      start_time: '07:00',
      rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
    });
    const step = makeEvent({
      kind: 'step',
      anchor_event_id: anchor.id,
      anchor_offset_minutes: -90,
      chain_order: 1,
      duration_minutes: 20,
      start_date: '2026-12-01',
      start_time: null,
    });
    const occ = expandOccurrences([anchor, step], [], range);
    const alarm = makeAlarm({
      time_mode: 'linked_event',
      alarm_time: null,
      linked_event_id: step.id,
      linked_anchor: 'start',
      offset_minutes: 0,
    });
    // 07:00 − 90 menit = 05:30 WIB, Selasa sampai Jumat lalu Senin.
    expect(iso(resolveAlarmTimes(alarm, ctx(occ)))).toEqual([
      '2026-12-07T22:30:00.000Z',
      '2026-12-08T22:30:00.000Z',
      '2026-12-09T22:30:00.000Z',
      '2026-12-10T22:30:00.000Z',
      '2026-12-13T22:30:00.000Z',
    ]);
  });

  it('event yang tidak ada (terhapus) = kosong', () => {
    const alarm = makeAlarm({
      time_mode: 'linked_event',
      alarm_time: null,
      linked_event_id: '00000000-0000-4000-8000-00000000dead',
      linked_anchor: 'start',
    });
    expect(resolveAlarmTimes(alarm, ctx([]))).toEqual([]);
  });
});

describe('resolveAlarmTimes: linked_prayer', () => {
  it('Subuh − 10 menit tiap hari (waktu Kemenag Jakarta)', () => {
    const settings = { ...defaultUserSettings().schedule.prayer, enabled: true };
    const occ = computePrayerOccurrences(
      { start: NOW, end: new Date('2026-12-15T00:00:00Z') },
      { latitude: -6.2088, longitude: 106.8456 },
      settings,
      TZ,
    );
    const alarm = makeAlarm({
      time_mode: 'linked_prayer',
      alarm_time: null,
      linked_prayer: 'subuh',
      offset_minutes: -10,
    });
    const times = resolveAlarmTimes(alarm, ctx(occ));
    const subuh = occ.filter((o) => o.prayer === 'subuh' && o.start > NOW);
    expect(times).toHaveLength(7);
    expect(times[0]?.getTime()).toBe((subuh[0]?.start.getTime() ?? 0) - 10 * 60_000);
  });
});

describe('fallbackClock', () => {
  it('jam lokal dari waktu terakhir, untuk dipakai native setelah horizon habis', () => {
    expect(
      fallbackClock([new Date('2026-12-08T21:25:00Z'), new Date('2026-12-09T21:27:00Z')], TZ),
    ).toBe('04:27');
    expect(fallbackClock([], TZ)).toBeNull();
  });
});

describe('alarm sekali yang sudah lewat', () => {
  const once = (day: string, clock = '20:00') =>
    makeAlarm({ alarm_time: `${clock}:00`, once_date: day });

  it('lewat begitu jamnya tiba; yang berulang atau ikut jadwal tidak pernah lewat', () => {
    expect(isAlarmPast(once('2026-12-07'), NOW, TZ)).toBe(true);
    expect(isAlarmPast(once('2026-12-07', '21:00'), NOW, TZ)).toBe(true);
    expect(isAlarmPast(once('2026-12-07', '21:01'), NOW, TZ)).toBe(false);
    expect(isAlarmPast(once('2026-12-08'), NOW, TZ)).toBe(false);
    expect(isAlarmPast(makeAlarm({ alarm_time: '05:00', repeat_days: [1] }), NOW, TZ)).toBe(false);
    expect(isAlarmPast(makeAlarm({ time_mode: 'linked_prayer' }), NOW, TZ)).toBe(false);
  });

  it('memakai zona waktu pengguna', () => {
    // 21:00 WIB = 23:00 WIT, jadi jam 22:00 di Jayapura sudah lewat.
    expect(isAlarmPast(once('2026-12-07', '22:00'), NOW, 'Asia/Jayapura')).toBe(true);
  });

  it('tanggal berikutnya: hari ini bila jamnya belum lewat, selain itu besok', () => {
    expect(nextOnceDate('22:00', NOW, TZ)).toBe('2026-12-07');
    expect(nextOnceDate('21:00:00', NOW, TZ)).toBe('2026-12-08');
    expect(nextOnceDate('05:00', NOW, TZ)).toBe('2026-12-08');
  });

  it('dinyalakan lagi berarti berbunyi di jam itu berikutnya, bukan di tanggal yang lewat', () => {
    expect(switchAlarm(once('2026-12-05', '05:00'), true, NOW, TZ)).toEqual({
      is_enabled: true,
      once_date: '2026-12-08',
    });
    const next = { ...once('2026-12-05', '05:00') };
    const on = { ...next, ...switchAlarm(next, true, NOW, TZ) };
    expect(iso(resolveAlarmTimes(on, ctx()))).toEqual(['2026-12-07T22:00:00.000Z']);
  });

  it('selain itu tanggalnya tidak berubah', () => {
    expect(switchAlarm(once('2026-12-09'), true, NOW, TZ)).toEqual({ is_enabled: true });
    expect(switchAlarm(once('2026-12-05'), false, NOW, TZ)).toEqual({ is_enabled: false });
    expect(
      switchAlarm(makeAlarm({ alarm_time: '05:00', repeat_days: [1] }), true, NOW, TZ),
    ).toEqual({ is_enabled: true });
  });
});

// Pastikan pabrik menghasilkan baris yang lolos skema (mencegah tes palsu-hijau).
it('makeAlarm sesuai skema wake_alarms', async () => {
  const { wakeAlarmsRowSchema } = await import('../schemas');
  const row: RowOf<'wake_alarms'> = makeAlarm({ alarm_time: '05:00' });
  expect(wakeAlarmsRowSchema.parse(row)).toEqual(row);
});

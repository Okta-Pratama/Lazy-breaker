import { describe, expect, it } from 'vitest';
import { scheduleSettingsSchema } from '../schemas';
import { expandOccurrences } from './occurrences';
import { KEEPALIVE_KEY, notificationId, planNotifications } from './notifications';
import { computePrayerOccurrences } from './prayer';
import { at, makeEvent, wib } from './test-helpers';

const now = wib('2026-12-07', '07:00');
const range = { start: now, end: wib('2026-12-21') };

describe('notificationId', () => {
  it('deterministik, 31-bit positif, berbeda per offset', () => {
    const a = notificationId('ev:2026-12-07', 10);
    expect(a).toBe(notificationId('ev:2026-12-07', 10));
    expect(a).not.toBe(notificationId('ev:2026-12-07', 0));
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThanOrEqual(0x7fffffff);
  });
});

describe('planNotifications', () => {
  const kuliah = makeEvent({
    kind: 'routine',
    title: 'Kuliah',
    start_date: '2026-12-07',
    start_time: '08:00',
    rrule: 'FREQ=WEEKLY;BYDAY=MO',
    reminder_offsets: [60, 10],
  });

  it('satu notifikasi per offset; yang sudah lewat & di luar horizon dibuang; urut waktu', () => {
    const occ = expandOccurrences([kuliah], [], range);
    const plan = planNotifications(occ, { now, horizonDays: 14 });
    const events = plan.filter((p) => p.occurrenceKey !== KEEPALIVE_KEY);
    // 7 Des: 07:00 (−60) sudah tepat "sekarang" → dibuang; 07:50 (−10) masuk. 14 Des: dua-duanya.
    expect(events.map((p) => [p.occurrenceKey.slice(-10), p.offsetMinutes])).toEqual([
      ['2026-12-07', 10],
      ['2026-12-14', 60],
      ['2026-12-14', 10],
    ]);
    expect(events[0]).toMatchObject({
      channel: 'jadwal',
      title: 'Kuliah',
      at: wib('2026-12-07', '07:50').toISOString(),
      startsAt: wib('2026-12-07', '08:00').toISOString(),
      actions: ['done', 'snooze', 'skip'],
    });
  });

  it('penjadwalan ulang menghasilkan id yang sama (idempoten)', () => {
    const occ = expandOccurrences([kuliah], [], range);
    expect(planNotifications(occ, { now, horizonDays: 14 }).map((p) => p.id)).toEqual(
      planNotifications(occ, { now, horizonDays: 14 }).map((p) => p.id),
    );
  });

  it('kejadian yang sudah di-check-in tidak diingatkan', () => {
    const occ = expandOccurrences([kuliah], [], range);
    const plan = planNotifications(occ, {
      now,
      horizonDays: 14,
      doneKeys: new Set([at(occ, 0).key]),
    });
    expect(plan.some((p) => p.occurrenceKey === at(occ, 0).key)).toBe(false);
  });

  it('kanal: sholat & rangkaian; langkah membawa judul langkah berikutnya', () => {
    const mandi = makeEvent({
      kind: 'step',
      title: 'Mandi',
      start_time: null,
      duration_minutes: 15,
      anchor_event_id: kuliah.id,
      anchor_offset_minutes: -35,
      chain_order: 0,
      reminder_offsets: [0],
    });
    const sarapan = makeEvent({
      kind: 'step',
      title: 'Sarapan',
      start_time: null,
      duration_minutes: 20,
      anchor_event_id: kuliah.id,
      anchor_offset_minutes: -20,
      chain_order: 1,
      reminder_offsets: [0],
    });
    const prayers = computePrayerOccurrences(
      { start: now, end: wib('2026-12-08') },
      { latitude: -6.1754, longitude: 106.8272 },
      scheduleSettingsSchema.parse({}).prayer,
      'Asia/Jakarta',
    );
    const occ = [...expandOccurrences([kuliah, mandi, sarapan], [], range), ...prayers];
    const plan = planNotifications(occ, { now, horizonDays: 1 });
    const step = plan.find((p) => p.title === 'Mandi');
    expect(step).toMatchObject({ channel: 'rangkaian', nextTitle: 'Sarapan', durationMinutes: 15 });
    expect(plan.find((p) => p.title === 'Sarapan')).toMatchObject({ nextTitle: 'Kuliah' });
    expect(plan.find((p) => p.title === 'Dzuhur')).toMatchObject({
      channel: 'sholat',
      kind: 'prayer',
    });
  });

  it('pengingat "buka aplikasi" di hari ke-12 tanpa aplikasi dibuka (03 §6)', () => {
    const plan = planNotifications([], { now, horizonDays: 14 });
    expect(plan).toEqual([
      expect.objectContaining({
        occurrenceKey: KEEPALIVE_KEY,
        channel: 'jadwal',
        at: new Date(now.getTime() + 12 * 86_400_000).toISOString(),
      }),
    ]);
    expect(planNotifications([], { now, horizonDays: 7 })).toEqual([]);
  });
});

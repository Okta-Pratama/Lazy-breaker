import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import { describeAlarmTime, describeRepeat } from './describe';

const t = i18n.getFixedT('id');
const base = {
  id: 'a',
  user_id: 'u',
  created_at: '',
  updated_at: '',
  deleted_at: null,
  device_id: null,
  label: 'x',
  time_mode: 'fixed' as const,
  alarm_time: '05:00:00',
  repeat_days: [1, 2, 3, 4, 5],
  once_date: null,
  linked_event_id: null,
  linked_anchor: null,
  linked_prayer: null,
  offset_minutes: 0,
  sound: 'builtin:loud_1',
  volume_percent: 100,
  ramp_seconds: 0,
  vibrate: true,
  challenges: [],
  challenge_mode: 'sequence' as const,
  snooze_max: 0,
  snooze_minutes: 5,
  max_ring_minutes: 15,
  is_enabled: true,
};

describe('ringkasan alarm', () => {
  it('hari ulang', () => {
    expect(describeRepeat([], t)).toBe('Sekali');
    expect(describeRepeat([5, 1, 2, 3, 4], t)).toBe('Sen–Jum');
    expect(describeRepeat([1, 2, 3, 4, 5, 6, 7], t)).toBe('Setiap hari');
    expect(describeRepeat([3, 1], t)).toBe('Sen, Rab');
  });

  it('jam tetap, sholat, dan jadwal tertaut', () => {
    expect(describeAlarmTime(base, null, t)).toBe('05:00 · Sen–Jum');
    expect(
      describeAlarmTime(
        { ...base, time_mode: 'linked_prayer', linked_prayer: 'subuh', offset_minutes: -10 },
        null,
        t,
      ),
    ).toBe('10 menit sebelum Subuh');
    expect(
      describeAlarmTime(
        { ...base, time_mode: 'linked_event', linked_anchor: 'end', offset_minutes: 0 },
        'Tidur',
        t,
      ),
    ).toBe('Tepat saat Akhir Tidur');
  });
});

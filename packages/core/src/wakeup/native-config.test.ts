import { describe, expect, it } from 'vitest';
import type { Occurrence } from '../schedule';
import { buildWakeNativeConfig, wakeNativeConfigSchema } from './native-config';
import { makeAlarm } from './test-helpers';

const NOW = new Date('2026-12-07T14:00:00Z');
const DEVICE = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';
const base = {
  now: NOW,
  deviceId: DEVICE,
  timezone: 'Asia/Jakarta',
  occurrences: [],
  meetingAlarms: {},
  headphoneVolumeCapPercent: 40,
  sickModeUntil: null,
  mute: null,
};

describe('buildWakeNativeConfig', () => {
  it('lolos skema dan membawa aturan berulang agar native bisa menghitung sendiri', () => {
    const alarm = makeAlarm({ alarm_time: '05:00:00', repeat_days: [1, 2, 3, 4, 5] });
    const config = buildWakeNativeConfig({ ...base, alarms: [alarm] });
    expect(wakeNativeConfigSchema.parse(config)).toEqual(config);
    expect(config.alarms).toHaveLength(1);
    const [a] = config.alarms;
    expect(a?.repeat).toEqual({ clock: '05:00', days: [1, 2, 3, 4, 5] });
    expect(a?.fallbackClock).toBeNull();
    expect(a?.times[0]).toBe('2026-12-07T22:00:00.000Z');
    expect(a?.challenges).toEqual([{ type: 'face', holdSeconds: 3, requireEyesOpen: true }]);
  });

  it('hanya alarm untuk HP ini atau untuk semua HP; yang tanpa waktu bunyi dibuang', () => {
    const mine = makeAlarm({ alarm_time: '05:00', repeat_days: [2], device_id: DEVICE });
    const all = makeAlarm({ alarm_time: '06:00', repeat_days: [2] });
    const other = makeAlarm({ alarm_time: '05:00', repeat_days: [2], device_id: OTHER });
    const off = makeAlarm({ alarm_time: '05:00', repeat_days: [2], is_enabled: false });
    const config = buildWakeNativeConfig({ ...base, alarms: [mine, all, other, off] });
    expect(config.alarms.map((a) => a.id)).toEqual([mine.id, all.id]);
  });

  it('alarm sekali tidak membawa aturan berulang', () => {
    const once = makeAlarm({ alarm_time: '04:30', once_date: '2026-12-09' });
    const [a] = buildWakeNativeConfig({ ...base, alarms: [once] }).alarms;
    expect(a?.repeat).toBeNull();
    expect(a?.times).toEqual(['2026-12-08T21:30:00.000Z']);
  });

  it('tantangan kosong diganti wajah: alarm harus selalu punya cara dimatikan', () => {
    const alarm = makeAlarm({ alarm_time: '05:00', repeat_days: [2], challenges: [] });
    const [a] = buildWakeNativeConfig({ ...base, alarms: [alarm] }).alarms;
    expect(a?.challenges.map((c) => c.type)).toEqual(['face']);
  });

  it('alarm rapat berhenti dengan satu tombol dan ikut dibungkam', () => {
    const id = '33333333-3333-4333-8333-333333333333';
    const start = new Date('2026-12-08T02:00:00Z');
    const rapat: Occurrence = {
      key: `meeting:${id}:2026-12-08`,
      kind: 'once',
      title: 'Rapat pekanan',
      date: '2026-12-08',
      start,
      end: new Date('2026-12-08T03:00:00Z'),
      priority: 3,
      guardMode: 'none',
      category: 'rapat',
      reminderOffsets: [10],
      meeting: { id, spaceId: OTHER, spaceName: 'Tim', link: null, answer: 'yes' },
    };
    const mute = { until: null, mode: 'silent' as const };
    const build = (meetingAlarms: Record<string, number>) =>
      buildWakeNativeConfig({ ...base, alarms: [], occurrences: [rapat], meetingAlarms, mute });
    const config = build({ [id]: 10 });
    expect(wakeNativeConfigSchema.parse(config)).toEqual(config);
    expect(config.mute).toEqual(mute);
    expect(config.alarms).toMatchObject([
      {
        id: `meeting:${id}`,
        label: 'Rapat pekanan',
        dismiss: 'button',
        repeat: null,
        times: ['2026-12-08T01:50:00.000Z'],
      },
    ]);
    expect(build({}).alarms).toEqual([]);
  });

  it('membawa bungkam yang masih berlaku; yang sudah lewat tidak dikirim', () => {
    const mute = { until: '2026-12-08T05:00:00.000Z', mode: 'vibrate' as const };
    expect(buildWakeNativeConfig({ ...base, alarms: [], mute }).mute).toEqual(mute);
    const past = { until: '2026-12-07T13:00:00.000Z', mode: 'silent' as const };
    expect(buildWakeNativeConfig({ ...base, alarms: [], mute: past }).mute).toBeNull();
  });

  it('meneruskan Mode Sakit dan batas volume headset', () => {
    const config = buildWakeNativeConfig({
      ...base,
      alarms: [],
      sickModeUntil: '2026-12-08T14:00:00.000Z',
      mute: null,
      headphoneVolumeCapPercent: 30,
    });
    expect(config.sickModeUntil).toBe('2026-12-08T14:00:00.000Z');
    expect(config.headphoneVolumeCapPercent).toBe(30);
  });
});

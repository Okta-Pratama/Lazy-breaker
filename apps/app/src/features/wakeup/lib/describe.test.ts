import { describe, expect, it } from 'vitest';
import i18n from '@/i18n';
import type { AlarmRow } from './alarm-draft';
import { describeAlarm, describeDays, describeEvery, describeMoment } from './describe';

const t = i18n.getFixedT('id');
const base: AlarmRow = {
  id: 'a',
  user_id: 'u',
  created_at: '',
  updated_at: '',
  deleted_at: null,
  device_id: null,
  label: 'Bangun',
  time_mode: 'fixed',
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
  challenge_mode: 'sequence',
  snooze_max: 0,
  snooze_minutes: 5,
  max_ring_minutes: 15,
  is_enabled: true,
};
const plain = (text: string) => text.replaceAll('\u00a0', ' ');

describe('keterangan alarm', () => {
  it('hari ulang', () => {
    expect(describeDays([], 'id', t)).toBe('Sekali saja');
    expect(describeDays([5, 1, 2, 3, 4], 'id', t)).toBe('Senin sampai Jumat');
    expect(describeDays([1, 2, 3, 4, 5, 6, 7], 'id', t)).toBe('Setiap hari');
    expect(describeDays([7, 6], 'id', t)).toBe('Sabtu dan Minggu');
    expect(describeDays([3, 1, 5], 'id', t)).toBe('Senin, Rabu, dan Jumat');
    expect(describeEvery([1], 'id', t)).toBe('Setiap Senin');
    expect(describeEvery([1, 2, 3, 4, 5, 6, 7], 'id', t)).toBe('Setiap hari');
  });

  it('pilihan waktu bunyi memakai kata sehari-hari', () => {
    const say = (...args: Parameters<typeof describeMoment>) => plain(describeMoment(...args));
    expect(say('event', { anchor: 'start', offset: -90 }, t)).toBe('1 jam 30 mnt sebelum mulai');
    expect(say('event', { anchor: 'start', offset: 0 }, t)).toBe('Tepat saat mulai');
    expect(say('event', { anchor: 'end', offset: 0 }, t)).toBe('Tepat saat selesai');
    expect(say('sleep', { anchor: 'end', offset: -15 }, t)).toBe('15 mnt sebelum bangun');
    expect(say('sleep', { anchor: 'start', offset: 0 }, t)).toBe('Tepat saat tidur');
    expect(say('prayer', { anchor: 'start', offset: 10 }, t, 'Subuh')).toBe('10 mnt setelah Subuh');
  });

  it('di daftar: harinya, atau apa yang diikuti', () => {
    const list = (patch: Partial<AlarmRow>, event?: Parameters<typeof describeAlarm>[1]) =>
      plain(describeAlarm({ ...base, ...patch }, event, 'id', t));
    const kuliah = { id: 'e', title: 'Basis Data', kind: 'recurring' as const };
    expect(list({})).toBe('Senin sampai Jumat');
    expect(list({ time_mode: 'linked_prayer', linked_prayer: 'subuh', offset_minutes: -10 })).toBe(
      '10 mnt sebelum Subuh',
    );
    const linked = {
      time_mode: 'linked_event' as const,
      linked_anchor: 'start' as const,
      offset_minutes: -10,
    };
    expect(list(linked, kuliah)).toBe('10 mnt sebelum Basis Data');
    expect(list({ ...linked, offset_minutes: 0 }, kuliah)).toBe('Tepat saat Basis Data mulai');
    // Namanya sama dengan jadwalnya: tidak disebut dua kali.
    expect(list({ ...linked, label: 'Basis Data' }, kuliah)).toBe('10 mnt sebelum mulai');
    expect(list(linked)).toBe('Jadwalnya sudah dihapus. Pilih jadwal lain.');
  });
});

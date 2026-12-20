import type { RowOf } from '../schemas';

/** Pabrik baris untuk tes modul wakeup (tidak diekspor dari index). */
export const USER = '00000000-0000-4000-8000-000000000001';

let counter = 0;

export function makeAlarm(overrides: Partial<RowOf<'wake_alarms'>> = {}): RowOf<'wake_alarms'> {
  counter += 1;
  return {
    id: `00000000-0000-4000-8000-${String(9000 + counter).padStart(12, '0')}`,
    user_id: USER,
    created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z',
    deleted_at: null,
    device_id: null,
    label: 'Bangun!',
    time_mode: 'fixed',
    alarm_time: null,
    repeat_days: [],
    once_date: null,
    linked_event_id: null,
    linked_anchor: null,
    linked_prayer: null,
    offset_minutes: 0,
    sound: 'builtin:loud_1',
    volume_percent: 100,
    ramp_seconds: 0,
    vibrate: true,
    challenges: [{ type: 'face', holdSeconds: 3, requireEyesOpen: true }],
    challenge_mode: 'sequence',
    snooze_max: 0,
    snooze_minutes: 5,
    max_ring_minutes: 15,
    is_enabled: true,
    ...overrides,
  };
}

export function makeWakeLog(overrides: Partial<RowOf<'wake_logs'>> = {}): RowOf<'wake_logs'> {
  counter += 1;
  return {
    id: `00000000-0000-4000-8000-${String(9500 + counter).padStart(12, '0')}`,
    user_id: USER,
    created_at: '2026-12-08T00:00:00Z',
    updated_at: '2026-12-08T00:00:00Z',
    alarm_id: null,
    device_id: null,
    scheduled_for: '2026-12-07T22:00:00Z',
    rang_at: '2026-12-07T22:00:00Z',
    dismissed_at: '2026-12-07T22:02:00Z',
    dismissed_by: 'challenge',
    snooze_count: 0,
    challenge_results: [],
    ...overrides,
  };
}

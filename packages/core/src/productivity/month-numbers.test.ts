import { describe, expect, it } from 'vitest';
import { monthNumbers } from './month-numbers';

const now = new Date('2026-12-25T05:00:00Z');
const session = (started_at: string, over = {}) => ({
  user_id: 'a',
  activity_type_id: 'fokus',
  started_at,
  ended_at: new Date(Date.parse(started_at) + 3_600_000).toISOString(),
  paused_seconds: 0,
  idle_seconds: 0,
  idle_kept_seconds: 0,
  ...over,
});
const card = (completed_at: string | null, assignee_id: string | null = null, user_id = 'a') => ({
  user_id,
  assignee_id,
  completed_at,
});
const run = (over: Partial<Parameters<typeof monthNumbers>[0]>) =>
  monthNumbers({
    userId: 'a',
    sessions: [],
    types: [
      { id: 'fokus', is_productive: true },
      { id: 'main', is_productive: false },
    ],
    cards: [],
    notebooks: [],
    now,
    timeZone: 'Asia/Jakarta',
    ...over,
  });

describe('monthNumbers', () => {
  it('menjumlahkan sesi produktif sejak tanggal 1 di zona waktu pengguna', () => {
    const sessions = [
      session('2026-11-30T17:00:00Z', { paused_seconds: 600 }), // 1 Des 00.00 WIB
      session('2026-11-30T16:59:59Z'), // masih November
      session('2026-12-10T01:00:00Z', { activity_type_id: 'main' }),
      session('2026-12-10T01:00:00Z', { user_id: 'b' }),
      session('2026-12-25T04:30:00Z', { ended_at: null }), // berjalan 30 menit
    ];
    expect(run({ sessions }).focusSeconds).toBe(3000 + 1800);
  });

  it('menghitung tugas selesai milik penanggung jawabnya, atau pembuatnya bila tidak ada', () => {
    const cards = [
      card('2026-12-02T00:00:00Z'),
      card('2026-12-02T00:00:00Z', 'b'),
      card('2026-12-02T00:00:00Z', 'a', 'b'),
      card('2026-11-20T00:00:00Z'),
      card(null),
    ];
    expect(run({ cards }).tasksDone).toBe(2);
  });

  it('buku: semua yang kutulis sendiri, bukan milik anggota lain', () => {
    const notebooks = [{ user_id: 'a' }, { user_id: 'a' }, { user_id: 'b' }];
    expect(run({ notebooks }).booksWritten).toBe(2);
  });
});

import { describe, expect, it } from 'vitest';
import { limitedToday, quotaSummary, usageStats } from './summary';

const day = '2026-12-14';

describe('quotaSummary', () => {
  it('jatah, terpakai semua perangkat, sisa, dan baris ledger urut (base dulu, penalti terakhir)', () => {
    const summary = quotaSummary(
      [
        {
          ledger_date: day,
          delta_minutes: -10,
          reason: 'penalty_missed_event',
          note: '{"count":1}',
          deleted_at: null,
        },
        {
          ledger_date: day,
          delta_minutes: 75,
          reason: 'base',
          note: '{"ratio":1.12,"multiplier":1.25}',
          deleted_at: null,
        },
        { ledger_date: day, delta_minutes: 0, reason: 'bonus_wake', note: null, deleted_at: null },
        {
          ledger_date: day,
          delta_minutes: 20,
          reason: 'earned_productive',
          note: null,
          deleted_at: null,
        },
        {
          ledger_date: '2026-12-13',
          delta_minutes: 60,
          reason: 'base',
          note: null,
          deleted_at: null,
        },
      ],
      [
        { usage_date: day, foreground_seconds: 1800, device_id: 'a' },
        { usage_date: day, foreground_seconds: 600, device_id: 'b' },
      ],
      day,
    );
    expect(summary).toMatchObject({ counted: true, granted: 85, used: 40, remaining: 45 });
    // Baris bernilai 0 disembunyikan dari "Kenapa?".
    expect(summary.rows.map((r) => r.reason)).toEqual([
      'base',
      'earned_productive',
      'penalty_missed_event',
    ]);
    expect(summary.rows[0]?.note).toEqual({ ratio: 1.12, multiplier: 1.25 });
  });

  it('sisa negatif berarti lewat dari jatah', () => {
    const s = quotaSummary(
      [{ ledger_date: day, delta_minutes: 10, reason: 'base', note: null, deleted_at: null }],
      [{ usage_date: day, foreground_seconds: 1800, device_id: 'a' }],
      day,
    );
    expect(s.remaining).toBe(-20);
  });

  it('alasan yang sama dijadikan satu baris, misalnya dua bonus Coach di hari yang sama', () => {
    const bonus = { ledger_date: day, reason: 'coach_adjust', note: null, deleted_at: null };
    const s = quotaSummary(
      [
        { ...bonus, delta_minutes: 10 },
        { ledger_date: day, delta_minutes: 60, reason: 'base', note: null, deleted_at: null },
        { ...bonus, delta_minutes: 15 },
      ],
      [],
      day,
    );
    expect(s.rows.map((r) => [r.reason, r.delta])).toEqual([
      ['base', 60],
      ['coach_adjust', 25],
    ]);
  });

  it('hari yang belum dihitung tidak sama dengan jatah nol', () => {
    expect(quotaSummary([], [], day)).toMatchObject({ counted: false, granted: 0, used: 0 });
  });
});

describe('usageStats', () => {
  it('menit per hari, kategori, aplikasi, blokir, darurat, dan uptime', () => {
    const stats = usageStats({
      days: ['2026-12-13', '2026-12-14'],
      ledger: [
        {
          ledger_date: '2026-12-13',
          delta_minutes: 60,
          reason: 'base',
          note: null,
          deleted_at: null,
        },
        {
          ledger_date: '2026-12-13',
          delta_minutes: -45,
          reason: 'penalty_guard_off',
          note: null,
          deleted_at: null,
        },
      ],
      usage: [
        {
          usage_date: '2026-12-13',
          app_id: 'ml',
          foreground_seconds: 1200,
          blocked_count: 2,
          device_id: 'a',
        },
        {
          usage_date: '2026-12-14',
          app_id: 'ml',
          foreground_seconds: 600,
          blocked_count: 1,
          device_id: 'a',
        },
        {
          usage_date: '2026-12-14',
          app_id: 'ig',
          foreground_seconds: 300,
          blocked_count: 0,
          device_id: 'a',
        },
        {
          usage_date: '2026-12-01',
          app_id: 'ig',
          foreground_seconds: 9999,
          blocked_count: 9,
          device_id: 'a',
        },
      ],
      apps: [
        { app_id: 'ml', display_name: 'Mobile Legends', category: 'game' },
        { app_id: 'ig', display_name: 'Instagram', category: 'social' },
      ],
      events: [
        {
          device_id: 'a',
          occurred_at: '2026-12-14T01:00:00Z',
          kind: 'emergency_unlock',
          details: {},
        },
        {
          device_id: 'a',
          occurred_at: '2026-12-14T02:00:00Z',
          kind: 'service_stopped',
          details: { reason: 'killed', gapSeconds: 4320 },
        },
      ],
      range: { start: new Date('2026-12-12T21:00:00Z'), end: new Date('2026-12-14T21:00:00Z') },
    });
    expect(stats.days).toEqual([
      { day: '2026-12-13', minutes: 20, granted: 15 },
      { day: '2026-12-14', minutes: 15, granted: null },
    ]);
    expect(stats.byCategory).toEqual([
      { category: 'game', minutes: 30 },
      { category: 'social', minutes: 5 },
    ]);
    expect(stats.byApp[0]).toEqual({
      appId: 'ml',
      name: 'Mobile Legends',
      minutes: 30,
      blocked: 3,
    });
    expect(stats.blocked).toBe(3);
    expect(stats.emergencies).toBe(1);
    // 72 menit mati dari 2 880 menit = 97,5%.
    expect(stats.uptimePercent).toBe(97.5);
  });

  it('uptime kosong bila Guard belum pernah berjalan', () => {
    const stats = usageStats({
      days: [day],
      ledger: [],
      usage: [],
      apps: [],
      events: [],
      range: { start: new Date(0), end: new Date(1) },
    });
    expect(stats.uptimePercent).toBeNull();
  });
});

describe('limitedToday', () => {
  it('satu baris per aplikasi, dijumlah dari semua perangkat, yang terlama di atas', () => {
    const apps = [
      { app_id: 'yt', display_name: 'YouTube' },
      { app_id: 'tt', display_name: 'TikTok' },
      { app_id: 'tt', display_name: 'TikTok' },
    ];
    const use = (app_id: string, minutes: number, usage_date = '2026-12-30') => ({
      app_id,
      usage_date,
      foreground_seconds: minutes * 60,
    });
    expect(
      limitedToday(apps, [use('tt', 10), use('tt', 15), use('yt', 40, '2026-12-29')], '2026-12-30'),
    ).toEqual([
      { appId: 'tt', name: 'TikTok', minutes: 25 },
      { appId: 'yt', name: 'YouTube', minutes: 0 },
    ]);
  });
});

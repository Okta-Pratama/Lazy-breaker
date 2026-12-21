import { describe, expect, it } from 'vitest';
import {
  clampBaseQuota,
  coachReportContentSchema,
  normalizeAiReport,
  templateReport,
} from './report';
import { makeMetrics, settingsWith } from './test-helpers';

const settings = settingsWith({
  guard: { baseDailyMinutes: 60, minDailyMinutes: 30, maxDailyMinutes: 65 },
});

describe('clampBaseQuota (04 §7 pengaman)', () => {
  it('maksimal ±20% dari jatah dasar dan tetap di [min, max]', () => {
    const wide = settingsWith({
      guard: { baseDailyMinutes: 60, minDailyMinutes: 0, maxDailyMinutes: 180 },
    });
    expect(clampBaseQuota(200, wide.guard)).toBe(72);
    expect(clampBaseQuota(10, wide.guard)).toBe(48);
    expect(clampBaseQuota(66.6, wide.guard)).toBe(67);
    expect(clampBaseQuota(200, settings.guard)).toBe(65); // max menang
    const floor = settingsWith({ guard: { baseDailyMinutes: 60, minDailyMinutes: 55 } });
    expect(clampBaseQuota(10, floor.guard)).toBe(55); // min menang
  });
});

const aiReply = {
  summary: 'Minggu yang solid! Kamu konsisten ngoding pagi hari.',
  wins: ['Target tercapai 4 hari'],
  patterns: ['Paling fokus jam 09.00'],
  suggestions: [
    {
      title: 'Naikkan jatah santai sedikit',
      detail: 'Target sering tercapai, kamu layak dapat lebih.',
      action: { type: 'adjust_base_quota', payload: { minutes: 300 } },
    },
    {
      title: 'Bonus akhir pekan',
      detail: 'Hadiah kecil.',
      action: { type: 'bonus_once', payload: { minutes: 90 } },
    },
    {
      title: 'Jadwalkan olahraga',
      detail: 'Sore hari masih kosong.',
      action: {
        type: 'add_event',
        payload: { title: 'Jalan sore', startTime: '16:30', durationMinutes: 30 },
      },
    },
    { title: 'Kebanyakan', detail: 'Saran keempat dibuang.', action: null },
  ],
  suggestedBaseQuotaMinutes: 300,
};

describe('normalizeAiReport', () => {
  it('menerima balasan valid, meng-clamp angka, dan memotong daftar yang kepanjangan', () => {
    const report = normalizeAiReport(aiReply, makeMetrics(), settings);
    expect(report).not.toBeNull();
    expect(coachReportContentSchema.parse(report)).toEqual(report);
    expect(report?.summary).toBe(aiReply.summary);
    expect(report?.wins).toEqual([{ text: 'Target tercapai 4 hari', key: null, params: {} }]);
    expect(report?.suggestedBaseQuotaMinutes).toBe(65);
    expect(report?.suggestions).toHaveLength(3);
    expect(report?.suggestions[0]?.action).toEqual({
      type: 'adjust_base_quota',
      payload: { minutes: 65 },
    });
    expect(report?.suggestions[1]?.action).toEqual({
      type: 'bonus_once',
      payload: { minutes: 15 },
    });
    expect(report?.suggestions[2]?.action).toMatchObject({ type: 'add_event' });
  });

  it('aksi yang rusak dibuang (saran tetap tampil), bentuk yang rusak = null', () => {
    const report = normalizeAiReport(
      {
        ...aiReply,
        suggestions: [{ title: 'x', detail: 'y', action: { type: 'delete_all', payload: {} } }],
      },
      makeMetrics(),
      settings,
    );
    expect(report?.suggestions[0]?.action).toBeNull();
    expect(normalizeAiReport({ summary: 'tanpa field lain' }, makeMetrics(), settings)).toBeNull();
    expect(normalizeAiReport('bukan objek', makeMetrics(), settings)).toBeNull();
    expect(normalizeAiReport({ ...aiReply, summary: '' }, makeMetrics(), settings)).toBeNull();
  });

  it('ringkasan lebih dari 150 kata ditolak (permintaan ≤ 120 kata)', () => {
    const long = Array.from({ length: 151 }, () => 'kata').join(' ');
    expect(normalizeAiReport({ ...aiReply, summary: long }, makeMetrics(), settings)).toBeNull();
  });

  it('jatah tidak disarankan bila Guard mati', () => {
    const off = settingsWith({ guard: { enabled: false } });
    const report = normalizeAiReport(aiReply, makeMetrics(), off);
    expect(report?.suggestedBaseQuotaMinutes).toBeNull();
    expect(report?.suggestions.map((s) => s.action?.type ?? null)).toEqual([
      null,
      null,
      'add_event',
    ]);
  });
});

describe('templateReport (cadangan tanpa AI)', () => {
  it('target sering tercapai → saran jatah +10% (lewat clamp), teks lewat kunci i18n', () => {
    const wide = settingsWith({ guard: { baseDailyMinutes: 60, maxDailyMinutes: 180 } });
    const report = templateReport(
      makeMetrics({ productivity: { ...makeMetrics().productivity, daysTargetMet: 5 } }),
      wide,
    );
    expect(report.summary).toBe('');
    expect(report.suggestedBaseQuotaMinutes).toBe(66);
    expect(report.suggestions[0]).toMatchObject({
      key: 'quotaUp',
      title: '',
      action: { type: 'adjust_base_quota', payload: { minutes: 66 } },
    });
    expect(report.wins.map((w) => w.key)).toContain('targetDays');
    expect(report.patterns.map((p) => p.key)).toContain('peakHour');
    expect(report.patterns.find((p) => p.key === 'peakHour')?.params).toEqual({ hour: 9 });
  });

  it('target jarang tercapai → turunkan target harian, bukan menghukum jatah', () => {
    const metrics = makeMetrics({
      productivity: { ...makeMetrics().productivity, daysTargetMet: 1 },
    });
    const report = templateReport(metrics, settingsWith({}));
    expect(report.suggestedBaseQuotaMinutes).toBeNull();
    expect(report.suggestions[0]).toMatchObject({
      key: 'goalDown',
      action: { type: 'set_goal', payload: { dailyTargetMinutes: 96 } },
    });
  });

  it('bangun sering telat dan darurat sering dipakai memberi saran tanpa aksi', () => {
    const metrics = makeMetrics({
      wake: { total: 5, onTime: 1, averageSecondsToWake: 600 },
      guard: { ...makeMetrics().guard, emergencyUnlocks: 3 },
    });
    const keys = templateReport(metrics, settingsWith({})).suggestions.map((s) => s.key);
    expect(keys).toEqual(expect.arrayContaining(['wakeLate', 'emergency']));
    expect(keys.length).toBeLessThanOrEqual(3);
  });

  it('minggu kosong tetap menghasilkan laporan yang valid', () => {
    const empty = makeMetrics({
      productivity: {
        ...makeMetrics().productivity,
        totalMinutes: 0,
        weightedMinutes: 0,
        daysTargetMet: 0,
        byHour: Array.from({ length: 24 }, () => 0),
        byType: [],
      },
    });
    const report = templateReport(empty, settingsWith({}));
    expect(coachReportContentSchema.parse(report)).toEqual(report);
    expect(report.patterns.map((p) => p.key)).not.toContain('peakHour');
    expect(report.suggestions.map((s) => s.key)).toEqual(['startTracking']);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { COACH_REPORT_JSON_SCHEMA, coachSystemPrompt, coachUserPrompt } from './prompt';
import { buildCoachReport, coachReportInsert } from './run';
import { makeMetrics, settingsWith } from './test-helpers';

const settings = settingsWith({});
const reply = {
  summary: 'Minggu yang bagus.',
  wins: ['Konsisten pagi hari'],
  patterns: [],
  suggestions: [{ title: 'Tidur lebih awal', detail: 'Coba jam 22.30.', action: null }],
  suggestedBaseQuotaMinutes: null,
};

describe('prompt', () => {
  it('bahasa mengikuti profil dan metrik dikirim apa adanya', () => {
    expect(coachSystemPrompt('id')).toContain('Bahasa Indonesia');
    expect(coachSystemPrompt('en')).toContain('English');
    const metrics = makeMetrics();
    const user = coachUserPrompt(metrics);
    expect(user).toContain('2026-12-07');
    expect(user).toContain(JSON.stringify(metrics, null, 2));
  });

  it('skema JSON mewajibkan semua field dan menolak field tambahan', () => {
    expect(COACH_REPORT_JSON_SCHEMA).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['summary', 'wins', 'patterns', 'suggestions', 'suggestedBaseQuotaMinutes'],
    });
  });
});

describe('buildCoachReport', () => {
  it('tanpa generator (kunci API belum ada) → template', async () => {
    const built = await buildCoachReport({ metrics: makeMetrics(), settings, locale: 'id' });
    expect(built).toMatchObject({ source: 'template', model: null, error: null });
    expect(built.content.summary).toBe('');
  });

  it('balasan valid → laporan AI dengan nama model; prompt membawa metrik & skema', async () => {
    const generate = vi.fn(() => Promise.resolve(reply));
    const metrics = makeMetrics();
    const built = await buildCoachReport({
      metrics,
      settings,
      locale: 'en',
      generate,
      model: 'claude-haiku-5-5',
    });
    expect(built).toMatchObject({ source: 'ai', model: 'claude-haiku-5-5', error: null });
    expect(built.content.summary).toBe('Minggu yang bagus.');
    expect(generate).toHaveBeenCalledWith({
      system: coachSystemPrompt('en'),
      user: coachUserPrompt(metrics),
      schema: COACH_REPORT_JSON_SCHEMA,
    });
  });

  it('balasan rusak atau error API → template, alasan dicatat', async () => {
    const invalid = await buildCoachReport({
      metrics: makeMetrics(),
      settings,
      locale: 'id',
      generate: () => Promise.resolve({ summary: 42 }),
      model: 'claude-haiku-5-5',
    });
    expect(invalid).toMatchObject({ source: 'template', model: null, error: 'invalid_reply' });

    const failed = await buildCoachReport({
      metrics: makeMetrics(),
      settings,
      locale: 'id',
      generate: () => Promise.reject(new Error('529 overloaded')),
      model: 'claude-haiku-5-5',
    });
    expect(failed).toMatchObject({ source: 'template', error: '529 overloaded' });
  });

  it('baris insert coach_reports berisi metrik, isi laporan, dan periode', async () => {
    const metrics = makeMetrics();
    const built = await buildCoachReport({
      metrics,
      settings,
      locale: 'id',
      generate: () => Promise.resolve(reply),
      model: 'm',
    });
    expect(coachReportInsert('u1', metrics, built)).toEqual({
      user_id: 'u1',
      period_start: '2026-12-07',
      period_end: '2026-12-13',
      metrics,
      summary: 'Minggu yang bagus.',
      wins: built.content.wins,
      patterns: [],
      suggestions: built.content.suggestions,
      suggested_base_quota_minutes: null,
      model: 'm',
    });
  });
});

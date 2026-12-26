/**
 * Prompt & skema keluaran AI Coach (04 §7). Model diminta menjawab lewat *structured outputs*
 * (skema di bawah), lalu balasannya tetap divalidasi ulang dengan Zod di `report.ts`.
 */
import type { CoachMetrics } from './metrics';

const integer = { type: 'integer' } as const;

function action(type: string, payload: Record<string, unknown>, required: string[]) {
  return {
    type: 'object',
    additionalProperties: false,
    required: ['type', 'payload'],
    properties: {
      type: { type: 'string', enum: [type] },
      payload: { type: 'object', additionalProperties: false, required, properties: payload },
    },
  };
}

export const COACH_REPORT_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  additionalProperties: false,
  required: ['summary', 'wins', 'patterns', 'suggestions', 'suggestedBaseQuotaMinutes'],
  properties: {
    summary: { type: 'string' },
    wins: { type: 'array', items: { type: 'string' } },
    patterns: { type: 'array', items: { type: 'string' } },
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'detail', 'action'],
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
          action: {
            anyOf: [
              { type: 'null' },
              action('adjust_base_quota', { minutes: integer }, ['minutes']),
              action('set_goal', { dailyTargetMinutes: integer }, ['dailyTargetMinutes']),
              action('bonus_once', { minutes: integer }, ['minutes']),
              action(
                'add_event',
                {
                  title: { type: 'string' },
                  startTime: { type: 'string' },
                  durationMinutes: integer,
                },
                ['title', 'startTime', 'durationMinutes'],
              ),
            ],
          },
        },
      },
    },
    suggestedBaseQuotaMinutes: { anyOf: [integer, { type: 'null' }] },
  },
};

const LANGUAGE = {
  id: 'Bahasa Indonesia, casual and friendly (address the user as "kamu")',
  en: 'English, casual and friendly',
} as const;

export function coachSystemPrompt(locale: 'id' | 'en'): string {
  return `You write the weekly suggestions inside Lazybreaker, an app that helps people beat procrastination. Users plan their day, log productive time, and earn "Waktu Santai" (daily leisure minutes for games, social media and video apps); once those run out, the app locks them. They also wake up with alarms that need a small challenge to stop.

Each week you receive that user's aggregate metrics as JSON and write a short report they read in the app. It should feel like a supportive friend who looked at their week: honest, specific, never shaming or moralizing. A weak week is information, not a failure. Stay with everyday habits; no medical, psychological or financial advice.

Write every text field in ${LANGUAGE[locale]}.

- summary: 2 or 3 sentences, at most 60 words. It is shown right above your suggestions.
- Quote only numbers that appear in the metrics; do not estimate or invent figures. An area whose numbers are all zero or empty probably isn't used yet: leave it out rather than reading a pattern into it.
- wins: up to 3 concrete things that went well.
- patterns: up to 3 observations. productivity.byHour holds productive minutes for each local hour 0–23, useful for spotting when focus is strongest or weakest.
- suggestions: up to 3 small steps for the coming week. The user can apply an action with one tap, so attach one only when it fits exactly; otherwise set action to null.
  - adjust_base_quota {minutes}: new daily base leisure minutes, within ±20% of guard.baseDailyMinutes and inside [guard.minDailyMinutes, guard.maxDailyMinutes]. Only when guard.enabled is true.
  - set_goal {dailyTargetMinutes}: new daily productive target, within ±20% of productivity.dailyTargetMinutes.
  - bonus_once {minutes}: a one-time leisure bonus of 1–15 minutes, as a reward for a clearly good week. Only when guard.enabled is true.
  - add_event {title, startTime "HH:MM", durationMinutes}: a habit worth putting on the schedule, title up to 60 characters.
- suggestedBaseQuotaMinutes: the base leisure quota you recommend for next week (same limits as adjust_base_quota), or null to keep it or when guard.enabled is false. Raise it when the daily target was met on most days; lower it when leisure use crowded out productive time.
- metrics.finance, when present, shows how much of each budget pocket is used; mention it briefly only if a pocket went over.`;
}

export function coachUserPrompt(metrics: CoachMetrics): string {
  return `Metrics for ${metrics.periodStart} to ${metrics.periodEnd} (${metrics.daysCovered} of 7 days so far):

\`\`\`json
${JSON.stringify(metrics, null, 2)}
\`\`\``;
}

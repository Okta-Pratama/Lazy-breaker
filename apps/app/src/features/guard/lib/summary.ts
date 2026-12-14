import { guardOffMinutes, type LocalDay } from '@lazy-breaker/core';

/** Urutan tampil "Kenapa kuotaku segini?": jatah, tambahan, bonus, lalu penalti. */
const REASON_ORDER = [
  'base',
  'earned_productive',
  'bonus_wake',
  'bonus_sleep',
  'bonus_streak',
  'rollover',
  'manual_adjust',
  'coach_adjust',
  'penalty_sleep_violation',
  'penalty_overuse',
  'penalty_missed_event',
  'penalty_guard_off',
];

export interface LedgerLike {
  ledger_date: string;
  delta_minutes: number;
  reason: string;
  note: string | null;
  deleted_at: string | null;
}

export interface QuotaRow {
  reason: string;
  delta: number;
  note: Record<string, unknown> | null;
}

export interface QuotaSummary {
  granted: number;
  /** Menit dipakai di semua perangkat hari ini. */
  used: number;
  remaining: number;
  rows: QuotaRow[];
}

function parseNote(note: string | null): Record<string, unknown> | null {
  if (!note) return null;
  try {
    const value: unknown = JSON.parse(note);
    return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Ringkasan Waktu Santai satu hari untuk cincin & "Kenapa kuotaku segini?". */
export function quotaSummary(
  ledger: readonly LedgerLike[],
  usage: readonly { usage_date: string; foreground_seconds: number; device_id: string }[],
  day: LocalDay,
): QuotaSummary {
  const live = ledger.filter((r) => r.ledger_date === day && r.deleted_at === null);
  const granted = Math.max(
    0,
    live.reduce((sum, r) => sum + r.delta_minutes, 0),
  );
  const used = Math.round(
    usage.filter((u) => u.usage_date === day).reduce((s, u) => s + u.foreground_seconds, 0) / 60,
  );
  const rank = (reason: string) => {
    const i = REASON_ORDER.indexOf(reason);
    return i === -1 ? REASON_ORDER.length : i;
  };
  return {
    granted,
    used,
    remaining: Math.max(0, granted - used),
    rows: live
      .filter((r) => r.delta_minutes !== 0)
      .sort((a, b) => rank(a.reason) - rank(b.reason))
      .map((r) => ({ reason: r.reason, delta: r.delta_minutes, note: parseNote(r.note) })),
  };
}

export interface UsageStats {
  days: { day: LocalDay; minutes: number }[];
  byCategory: { category: string; minutes: number }[];
  byApp: { appId: string; name: string; minutes: number; blocked: number }[];
  blocked: number;
  emergencies: number;
  /** % waktu Guard menyala dalam rentang; null bila Guard belum pernah berjalan. */
  uptimePercent: number | null;
}

/** Statistik Guard untuk rentang hari (04 §7): per hari, kategori, aplikasi, blokir, uptime. */
export function usageStats(input: {
  days: readonly LocalDay[];
  usage: readonly {
    usage_date: string;
    app_id: string;
    foreground_seconds: number;
    blocked_count: number;
    device_id: string;
  }[];
  apps: readonly { app_id: string; display_name: string; category: string }[];
  events: readonly { device_id: string; occurred_at: string; kind: string; details: unknown }[];
  range: { start: Date; end: Date };
}): UsageStats {
  const daySet = new Set(input.days);
  const rows = input.usage.filter((u) => daySet.has(u.usage_date));
  const appInfo = new Map(input.apps.map((a) => [a.app_id, a]));
  const minutes = (seconds: number) => Math.round(seconds / 60);

  const perDay = new Map<string, number>();
  const perCategory = new Map<string, number>();
  const perApp = new Map<string, { seconds: number; blocked: number }>();
  for (const u of rows) {
    perDay.set(u.usage_date, (perDay.get(u.usage_date) ?? 0) + u.foreground_seconds);
    const category = appInfo.get(u.app_id)?.category ?? 'other';
    perCategory.set(category, (perCategory.get(category) ?? 0) + u.foreground_seconds);
    const app = perApp.get(u.app_id) ?? { seconds: 0, blocked: 0 };
    app.seconds += u.foreground_seconds;
    app.blocked += u.blocked_count;
    perApp.set(u.app_id, app);
  }

  const inRange = input.events.filter((e) => {
    const t = Date.parse(e.occurred_at);
    return t >= input.range.start.getTime() && t < input.range.end.getTime();
  });
  const everRan = input.events.some(
    (e) => e.kind === 'service_started' || e.kind === 'service_stopped',
  );
  const total = (input.range.end.getTime() - input.range.start.getTime()) / 60_000;
  const off = guardOffMinutes(input.events, input.range);

  return {
    days: input.days.map((day) => ({ day, minutes: minutes(perDay.get(day) ?? 0) })),
    byCategory: [...perCategory]
      .map(([category, seconds]) => ({ category, minutes: minutes(seconds) }))
      .sort((a, b) => b.minutes - a.minutes),
    byApp: [...perApp]
      .map(([appId, v]) => ({
        appId,
        name: appInfo.get(appId)?.display_name ?? appId,
        minutes: minutes(v.seconds),
        blocked: v.blocked,
      }))
      .sort((a, b) => b.minutes - a.minutes),
    blocked: rows.reduce((s, u) => s + u.blocked_count, 0),
    emergencies: inRange.filter((e) => e.kind === 'emergency_unlock').length,
    uptimePercent:
      everRan && total > 0 ? Math.round(Math.max(0, 1 - off / total) * 1000) / 10 : null,
  };
}

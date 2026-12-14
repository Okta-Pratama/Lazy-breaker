/**
 * Laporan jam ruang tim (11-fitur-tim §5.4). Dihitung di klien dari `activity_sessions` yang
 * sudah disaring RLS (Owner/Admin: semua anggota; Editor: miliknya), jadi angka di layar sama
 * dengan sesi mentah. Sesi dihitung ke hari lokal saat ia dimulai.
 */
import { activeSeconds } from '../productivity/session';
import { addDays, toLocalDay, type LocalDay } from '../time';

export interface ReportSession {
  id: string;
  user_id: string;
  card_id: string | null;
  started_at: string;
  ended_at: string | null;
  paused_seconds: number;
  active_seconds: number | null;
  idle_seconds: number;
  idle_kept_seconds: number;
  deleted_at: string | null;
}

export type ReportRangeKind = 'today' | 'week' | 'month';
export type ReportGroupBy = 'member' | 'card' | 'day';

export interface DayRange {
  from: LocalDay;
  to: LocalDay;
}

export interface ReportTotals {
  activeSeconds: number;
  idleDiscardedSeconds: number;
  idleKeptSeconds: number;
  sessions: number;
}

export interface ReportGroup extends ReportTotals {
  /** id anggota, id kartu ('' = tanpa kartu), atau hari lokal. */
  key: string;
}

export interface TeamReport {
  groups: ReportGroup[];
  total: ReportTotals;
}

/** Rentang hari lokal (inklusif). Minggu dimulai Senin. */
export function reportRange(kind: ReportRangeKind, now: Date, timeZone: string): DayRange {
  const today = toLocalDay(now, timeZone);
  if (kind === 'today') return { from: today, to: today };
  if (kind === 'week') {
    const [y, m, d] = today.split('-').map(Number) as [number, number, number];
    const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const monday = addDays(today, -((weekday + 6) % 7));
    return { from: monday, to: addDays(monday, 6) };
  }
  const first = `${today.slice(0, 8)}01`;
  const [y, m] = today.split('-').map(Number) as [number, number];
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: first, to: `${today.slice(0, 8)}${String(lastDay).padStart(2, '0')}` };
}

function empty(): ReportTotals {
  return { activeSeconds: 0, idleDiscardedSeconds: 0, idleKeptSeconds: 0, sessions: 0 };
}

function add(target: ReportTotals, s: ReportSession, now: Date): void {
  target.activeSeconds +=
    s.ended_at !== null && s.active_seconds !== null ? s.active_seconds : activeSeconds(s, now);
  target.idleDiscardedSeconds += Math.max(0, s.idle_seconds - s.idle_kept_seconds);
  target.idleKeptSeconds += s.idle_kept_seconds;
  target.sessions += 1;
}

export function teamReport(
  sessions: readonly ReportSession[],
  options: {
    range: DayRange;
    timeZone: string;
    now: Date;
    groupBy: ReportGroupBy;
    onlyUserId?: string;
  },
): TeamReport {
  const groups = new Map<string, ReportTotals>();
  const total = empty();
  for (const s of sessions) {
    if (s.deleted_at !== null) continue;
    if (options.onlyUserId && s.user_id !== options.onlyUserId) continue;
    const day = toLocalDay(s.started_at, options.timeZone);
    if (day < options.range.from || day > options.range.to) continue;
    const key =
      options.groupBy === 'member'
        ? s.user_id
        : options.groupBy === 'card'
          ? (s.card_id ?? '')
          : day;
    const group = groups.get(key) ?? empty();
    add(group, s, options.now);
    groups.set(key, group);
    add(total, s, options.now);
  }
  const list = [...groups].map(([key, t]) => ({ key, ...t }));
  if (options.groupBy === 'day') list.sort((a, b) => a.key.localeCompare(b.key));
  else
    list.sort(
      (a, b) =>
        b.activeSeconds - a.activeSeconds ||
        (a.key === '' ? 1 : b.key === '' ? -1 : a.key.localeCompare(b.key)),
    );
  return { groups: list, total };
}

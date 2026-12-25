import type { RowOf } from '../schemas';
import type { LocalDay } from '../time';
import type { EventKind, Occurrence, Range } from './occurrences';
import { findPrayerGaps } from './prayer';

/** hard = Wajib×Wajib, warning = melibatkan Wajib, info = tanpa Wajib, sleep = memotong tidur. */
export type ConflictSeverity = 'hard' | 'warning' | 'info' | 'sleep';

export interface ConflictParty {
  eventId?: string;
  title: string;
  kind: Occurrence['kind'];
  priority: Occurrence['priority'];
}

export interface Conflict {
  /** Kunci pasangan yang stabil (id event diurutkan). */
  pairKey: string;
  severity: ConflictSeverity;
  a: ConflictParty;
  b: ConflictParty;
  /** Tanggal kejadian (milik kejadian yang mulai lebih awal), urut, unik. */
  dates: LocalDay[];
  /** Total menit tumpang-tindih di semua tanggal; untuk `sleep` = menit tidur yang hilang. */
  overlapMinutes: number;
  overlaps: Array<{ a: Occurrence; b: Occurrence; start: Date; end: Date }>;
}

const SEVERITY_RANK: Record<ConflictSeverity, number> = { hard: 0, sleep: 1, warning: 2, info: 3 };
const MINUTE = 60_000;

export function conflictSeverity(a: Occurrence, b: Occurrence): ConflictSeverity {
  if (a.kind === 'sleep' || b.kind === 'sleep') return 'sleep';
  if (a.priority === 3 && b.priority === 3) return 'hard';
  if (a.priority === 3 || b.priority === 3) return 'warning';
  // Spesifikasi hanya menyebut Fleksibel×Fleksibel; tanpa Wajib dianggap info juga (About #68).
  return 'info';
}

function party(o: Occurrence): ConflictParty {
  return { eventId: o.eventId, title: o.title, kind: o.kind, priority: o.priority };
}

function identity(o: Occurrence): string {
  // Tanpa id rapat, rapat yang berulang jadi satu bentrok per tanggal.
  return o.eventId ?? o.meeting?.id ?? o.key;
}

/**
 * Tumpang-tindih antar kejadian (03 §5): sweep-line, `a.end > b.start` = bentrok, bersentuhan tidak.
 * Sholat dilewati karena memakai aturan celah (`detectPrayerConflicts`).
 */
export function detectConflicts(
  occurrences: readonly Occurrence[],
  opts: { ignoreKinds?: readonly EventKind[] } = {},
): Conflict[] {
  const ignore = new Set<Occurrence['kind']>(['prayer', ...(opts.ignoreKinds ?? [])]);
  const sorted = occurrences
    .filter((o) => !ignore.has(o.kind))
    .sort((x, y) => x.start.getTime() - y.start.getTime());
  const groups = new Map<string, Conflict>();
  let active: Occurrence[] = [];

  for (const cur of sorted) {
    active = active.filter((o) => o.end > cur.start);
    for (const prev of active) {
      if (identity(prev) === identity(cur)) continue;
      const [first, second] = identity(prev) < identity(cur) ? [prev, cur] : [cur, prev];
      const pairKey = `${identity(first)}|${identity(second)}`;
      const start = cur.start;
      const end = new Date(Math.min(prev.end.getTime(), cur.end.getTime()));
      let group = groups.get(pairKey);
      if (!group) {
        group = {
          pairKey,
          severity: conflictSeverity(first, second),
          a: party(first),
          b: party(second),
          dates: [],
          overlapMinutes: 0,
          overlaps: [],
        };
        groups.set(pairKey, group);
      }
      group.overlaps.push({ a: first, b: second, start, end });
      group.overlapMinutes += Math.round((end.getTime() - start.getTime()) / MINUTE);
      if (!group.dates.includes(prev.date)) group.dates.push(prev.date);
    }
    active.push(cur);
  }

  return [...groups.values()]
    .map((g) => ({ ...g, dates: [...g.dates].sort() }))
    .sort(
      (x, y) =>
        SEVERITY_RANK[x.severity] - SEVERITY_RANK[y.severity] ||
        (x.dates[0] ?? '').localeCompare(y.dates[0] ?? ''),
    );
}

export interface PrayerConflict {
  prayer: Occurrence;
  /** Kejadian yang menutup jendela sholat. */
  blockers: Occurrence[];
}

/** Sholat yang jendelanya tidak menyisakan celah ≥ durasi (03 §4 model jendela). */
export function detectPrayerConflicts(
  prayers: readonly Occurrence[],
  busy: readonly Occurrence[],
): PrayerConflict[] {
  const result: PrayerConflict[] = [];
  for (const prayer of prayers) {
    const window = prayer.window;
    if (prayer.kind !== 'prayer' || !window) continue;
    if (findPrayerGaps(prayer, busy).length > 0) continue;
    result.push({
      prayer,
      blockers: busy.filter(
        (o) => o.kind !== 'prayer' && o.end > window.start && o.start < window.end,
      ),
    });
  }
  return result;
}

export interface PrayerConflictGroup {
  key: string;
  prayer: Occurrence;
  /** Judul penghalang, unik dan urut kemunculan. */
  blockers: string[];
  dates: LocalDay[];
  /** Hanya tertutup jam tidur (umumnya Subuh): catatan ringan, bukan bentrok kegiatan. */
  sleepOnly: boolean;
}

/** Sholat + penghalangnya; sama setiap hari untuk jadwal rutin. */
function prayerCause({ prayer, blockers }: PrayerConflict): string {
  const ids = [...new Set(blockers.map(identity))].sort();
  return `${prayer.prayer ?? prayer.key}|${ids.join('|')}`;
}

/**
 * Gabungkan sholat tanpa celah yang sebabnya sama (sholat + penghalang), seperti pasangan bentrok
 * biasa. Tanpa ini jadwal rutin menghasilkan satu baris per hari selama 90 hari (About #158).
 */
export function groupPrayerConflicts(conflicts: readonly PrayerConflict[]): PrayerConflictGroup[] {
  const groups = new Map<string, PrayerConflictGroup>();
  for (const conflict of conflicts) {
    const { prayer, blockers } = conflict;
    const key = prayerCause(conflict);
    const group = groups.get(key);
    if (group) {
      if (!group.dates.includes(prayer.date)) group.dates.push(prayer.date);
      continue;
    }
    groups.set(key, {
      key,
      prayer,
      blockers: [...new Set(blockers.map((b) => b.title))],
      dates: [prayer.date],
      sleepOnly: blockers.length > 0 && blockers.every((b) => b.kind === 'sleep'),
    });
  }
  return [...groups.values()]
    .map((g) => ({ ...g, dates: [...g.dates].sort() }))
    .sort((a, b) => Number(a.sleepOnly) - Number(b.sleepOnly));
}

export interface FoundConflicts {
  pairs: Conflict[];
  prayers: PrayerConflict[];
}

/**
 * Pisahkan bentrok yang perlu dibereskan dulu (`near`, mulai sebelum `limit`) dari yang baru muncul
 * sesudahnya (`later`). Jadwal rutin yang sudah disebut di `near` tidak diulang, dan tanggal serta
 * menitnya hanya yang sebelum `limit` (T47).
 */
export function splitConflicts(
  { pairs, prayers }: FoundConflicts,
  limit: Date,
): { near: FoundConflicts; later: FoundConflicts } {
  const near: Conflict[] = [];
  const later: Conflict[] = [];
  for (const conflict of pairs) {
    const overlaps = conflict.overlaps.filter((o) => o.start < limit);
    if (overlaps.length === 0) {
      later.push(conflict);
      continue;
    }
    // Tanggalnya milik kejadian yang mulai lebih awal, sama seperti di `detectConflicts`.
    const dates = overlaps.map(({ a, b }) => (a.start <= b.start ? a.date : b.date));
    near.push({
      ...conflict,
      dates: [...new Set(dates)].sort(),
      overlapMinutes: overlaps.reduce(
        (sum, { start, end }) => sum + Math.round((end.getTime() - start.getTime()) / MINUTE),
        0,
      ),
      overlaps,
    });
  }
  const soon = prayers.filter(({ prayer }) => prayer.start < limit);
  const named = new Set(soon.map(prayerCause));
  return {
    near: { pairs: near, prayers: soon },
    later: { pairs: later, prayers: prayers.filter((p) => !named.has(prayerCause(p))) },
  };
}

/**
 * Slot kosong terdekat (durasi sama) di dalam `day` untuk memindah `target` (03 §5 langkah 5).
 * Sholat tidak dihitung sibuk karena fleksibel di dalam jendelanya.
 */
export function suggestSlot(
  target: Occurrence,
  busy: readonly Occurrence[],
  day: Range,
): Range | null {
  const duration = target.end.getTime() - target.start.getTime();
  const blocks = busy
    .filter(
      (o) => o.key !== target.key && o.kind !== 'prayer' && o.end > day.start && o.start < day.end,
    )
    .sort((a, b) => a.start.getTime() - b.start.getTime());
  const free: Range[] = [];
  let cursor = day.start.getTime();
  for (const b of blocks) {
    if (b.start.getTime() > cursor) free.push({ start: new Date(cursor), end: b.start });
    cursor = Math.max(cursor, b.end.getTime());
  }
  if (day.end.getTime() > cursor) free.push({ start: new Date(cursor), end: day.end });

  const wanted = target.start.getTime();
  let best: number | null = null;
  for (const f of free) {
    const latest = f.end.getTime() - duration;
    if (latest < f.start.getTime()) continue;
    const candidate = Math.min(Math.max(wanted, f.start.getTime()), latest);
    if (best === null || Math.abs(candidate - wanted) < Math.abs(best - wanted)) best = candidate;
  }
  return best === null ? null : { start: new Date(best), end: new Date(best + duration) };
}

export interface SleepWarning {
  occurrence: Occurrence;
  shortByMinutes: number;
}

/** Tidur terjadwal yang lebih pendek dari batas sehat (default 7 jam, 03 §5). */
export function sleepWarnings(
  occurrences: readonly Occurrence[],
  minHealthyMinutes: number,
): SleepWarning[] {
  return occurrences
    .filter((o) => o.kind === 'sleep')
    .map((o) => ({
      occurrence: o,
      shortByMinutes:
        minHealthyMinutes - Math.round((o.end.getTime() - o.start.getTime()) / MINUTE),
    }))
    .filter((w) => w.shortByMinutes > 0);
}

type SleepCheckin = Pick<RowOf<'checkins'>, 'event_id' | 'occurrence_date' | 'status'>;

/**
 * Utang tidur: Σ (target − tidur) untuk kejadian tidur yang sudah di-check-in.
 * done/late = tidur sesuai durasi jadwal; missed/skipped = dianggap tidak tidur sesuai jadwal.
 * Tanpa check-in tidak dihitung, karena belum ada data (About #68).
 */
export function sleepDebtMinutes(
  sleeps: readonly Occurrence[],
  checkins: readonly SleepCheckin[],
  targetMinutes: number,
): number {
  const status = new Map(checkins.map((c) => [`${c.event_id}:${c.occurrence_date}`, c.status]));
  let debt = 0;
  for (const o of sleeps) {
    if (o.kind !== 'sleep') continue;
    const s = status.get(`${o.eventId}:${o.date}`);
    if (!s) continue;
    const slept =
      s === 'done' || s === 'late' ? Math.round((o.end.getTime() - o.start.getTime()) / MINUTE) : 0;
    debt += Math.max(0, targetMinutes - slept);
  }
  return debt;
}

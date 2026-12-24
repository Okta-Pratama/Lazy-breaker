import type { Range } from '../schedule/occurrences';
import { addDays, localTimeOf, zonedDateTimeToInstant, type LocalDay } from '../time';

const MINUTE = 60_000;
const HOUR_MINUTES = 60;

export interface RulerBlock extends Range {
  kind: string;
}

export type RulerState = 'empty' | 'past' | 'current' | 'next';

export interface RulerTick {
  at: Date;
  state: RulerState;
  /** Jam yang ditulis di bawah garis ini (0–24), atau null. */
  hour: number | null;
}

export interface DayRuler extends Range {
  ticks: RulerTick[];
  /** Letak jarum "sekarang" (0 = kiri, 1 = kanan), null bila di luar garis. */
  now: number | null;
}

/** Yang sedang berjalan selalu menang, lalu yang akan datang: itu yang dicari pengguna. */
function stateOf(from: number, to: number, blocks: readonly RulerBlock[], now: number): RulerState {
  let state: RulerState = 'empty';
  for (const b of blocks) {
    if (b.start.getTime() >= to || b.end.getTime() <= from) continue;
    if (b.start.getTime() <= now && b.end.getTime() > now) return 'current';
    if (b.start.getTime() > now) state = 'next';
    else if (state === 'empty') state = 'past';
  }
  return state;
}

/**
 * Isi satu hari sebagai deretan garis (gaya-desain §4). Biasanya dari awal hari pengguna sampai
 * tengah malam; jam kecil sesudahnya hanya ditampilkan bila sedang dijalani atau ada kegiatannya,
 * karena umumnya hanya tidur.
 */
export function dayRuler(input: {
  day: LocalDay;
  /** Awal hari pengguna, `HH:MM`. */
  dayStart: string;
  timeZone: string;
  now: Date;
  blocks: readonly RulerBlock[];
  stepMinutes: number;
  labelEveryHours: number;
}): DayRuler {
  const { day, dayStart, timeZone, blocks } = input;
  const next = addDays(day, 1);
  const start = zonedDateTimeToInstant(day, dayStart, timeZone);
  const midnight = zonedDateTimeToInstant(next, '00:00', timeZone);
  const dayEnd = zonedDateTimeToInstant(next, dayStart, timeZone);
  const late =
    input.now >= midnight ||
    blocks.some((b) => b.kind !== 'sleep' && b.end > midnight && b.start < dayEnd);
  const end = late ? dayEnd : midnight;

  const step = input.stepMinutes * MINUTE;
  const now = input.now.getTime();
  const span = end.getTime() - start.getTime();
  const count = Math.round(span / step);
  const ticks = Array.from({ length: count + 1 }, (_, i): RulerTick => {
    const from = start.getTime() + i * step;
    const at = new Date(from);
    const { minutes } = localTimeOf(at, timeZone);
    const labelled = minutes % (input.labelEveryHours * HOUR_MINUTES) === 0;
    // Tengah malam di ujung hari ditulis 24, bukan 0.
    const hour = minutes === 0 && i > 0 ? 24 : Math.floor(minutes / HOUR_MINUTES);
    return { at, state: stateOf(from, from + step, blocks, now), hour: labelled ? hour : null };
  });
  const position = (now - start.getTime()) / span;
  return { start, end, ticks, now: position >= 0 && position <= 1 ? position : null };
}

export interface RulerNameItem extends Range {
  key: string;
  /** Yang lebih besar didahulukan bila tempatnya tidak cukup untuk semua. */
  weight: number;
}

export interface RulerName {
  key: string;
  left: number;
  width: number;
}

/**
 * Nama kegiatan di bawah garis. Jarak antarkegiatan sering terlalu sempit, jadi yang tidak muat
 * tidak ditulis daripada bertumpuk; daftar di bawah panel tetap memuat semuanya.
 */
export function placeNames(
  range: Range,
  items: readonly RulerNameItem[],
  size: { width: number; minWidth: number; maxWidth: number; gap: number },
): RulerName[] {
  const span = range.end.getTime() - range.start.getTime();
  const length = (o: Range) => o.end.getTime() - o.start.getTime();
  const placed: { key: string; left: number }[] = [];
  const ordered = items
    .filter((o) => o.start >= range.start && o.start < range.end)
    .sort((a, b) => b.weight - a.weight || length(b) - length(a) || +a.start - +b.start);
  for (const item of ordered) {
    const wanted = ((item.start.getTime() - range.start.getTime()) / span) * size.width;
    const left = Math.max(0, Math.min(wanted, size.width - size.minWidth));
    const room = size.minWidth + size.gap;
    if (placed.every((p) => Math.abs(p.left - left) >= room)) {
      placed.push({ key: item.key, left });
    }
  }
  placed.sort((a, b) => a.left - b.left);
  return placed.map((p, i) => {
    const next = placed[i + 1];
    const until = next ? next.left - size.gap : size.width;
    return {
      key: p.key,
      left: Math.round(p.left),
      width: Math.round(Math.min(size.maxWidth, until - p.left)),
    };
  });
}

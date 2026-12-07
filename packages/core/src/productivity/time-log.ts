/**
 * Catatan waktu ala Clockify (Bagian 3 perapian UI, About #86): daftar sesi per hari,
 * total per kartu, dan ubah jam sesi yang sudah selesai.
 */
import type { RowOf } from '../schemas';
import type { LocalDay } from '../time';
import { productiveDay, type DayOptions } from './aggregate';
import { activeSeconds } from './session';

export type LogSession = Pick<
  RowOf<'activity_sessions'>,
  | 'id'
  | 'activity_type_id'
  | 'card_id'
  | 'source'
  | 'started_at'
  | 'ended_at'
  | 'paused_seconds'
  | 'active_seconds'
  | 'idle_seconds'
  | 'idle_kept_seconds'
  | 'note'
  | 'deleted_at'
>;

export interface LogDay<T extends LogSession = LogSession> {
  day: LocalDay;
  /** Total detik aktif hari itu. */
  seconds: number;
  /** Terbaru dulu. */
  entries: T[];
}

/** Detik aktif sesi: nilai tersimpan bila selesai, dihitung sampai `now` bila masih berjalan. */
export function sessionSeconds(session: LogSession, now: Date): number {
  // `active_seconds` hanya terisi saat sesi diakhiri; hitung dari stempel waktu bila kosong.
  return session.ended_at === null || session.active_seconds === null
    ? activeSeconds(session, now)
    : session.active_seconds;
}

/**
 * Sesi selesai yang belum dihapus, dikelompokkan per hari produktif pengguna (batas hari,
 * sama seperti statistik). Sesi berjalan tidak masuk: ia tampil di bar timer.
 */
export function groupTimeLog<T extends LogSession>(
  sessions: readonly T[],
  options: DayOptions,
  now: Date,
  maxDays = Infinity,
): LogDay<T>[] {
  const days = new Map<LocalDay, LogDay<T>>();
  const sorted = sessions
    .filter((s) => s.deleted_at === null && s.ended_at !== null)
    .sort((a, b) => Date.parse(b.started_at) - Date.parse(a.started_at));
  for (const s of sorted) {
    const day = productiveDay(s.started_at, options);
    let group = days.get(day);
    if (!group) {
      if (days.size >= maxDays) break;
      group = { day, seconds: 0, entries: [] };
      days.set(day, group);
    }
    group.entries.push(s);
    group.seconds += sessionSeconds(s, now);
  }
  return [...days.values()];
}

/** Total detik aktif per kartu (termasuk sesi yang sedang berjalan). */
export function secondsByCard(sessions: readonly LogSession[], now: Date): Map<string, number> {
  const totals = new Map<string, number>();
  for (const s of sessions) {
    if (s.card_id === null || s.deleted_at !== null) continue;
    totals.set(s.card_id, (totals.get(s.card_id) ?? 0) + sessionSeconds(s, now));
  }
  return totals;
}

export type SessionEditError = 'order' | 'future' | 'too_long';

const MAX_EDIT_SECONDS = 24 * 3600;

/**
 * Patch saat jam sesi selesai diubah. Jeda dan idle yang dibuang tetap dikurangi (dipangkas
 * bila lebih panjang dari durasi baru), supaya mengubah jam tidak menambah waktu diam-diam.
 */
export function editSessionPatch(
  session: Pick<LogSession, 'paused_seconds' | 'idle_seconds' | 'idle_kept_seconds'>,
  input: { startedAt: Date; endedAt: Date; now: Date },
):
  | {
      ok: true;
      patch: {
        started_at: string;
        ended_at: string;
        paused_seconds: number;
        active_seconds: number;
      };
    }
  | { ok: false; error: SessionEditError } {
  const duration = Math.floor((input.endedAt.getTime() - input.startedAt.getTime()) / 1000);
  if (duration <= 0) return { ok: false, error: 'order' };
  if (input.endedAt.getTime() > input.now.getTime()) return { ok: false, error: 'future' };
  if (duration > MAX_EDIT_SECONDS) return { ok: false, error: 'too_long' };
  const paused = Math.min(session.paused_seconds, duration);
  const discardedIdle = Math.max(0, session.idle_seconds - session.idle_kept_seconds);
  return {
    ok: true,
    patch: {
      started_at: input.startedAt.toISOString(),
      ended_at: input.endedAt.toISOString(),
      paused_seconds: paused,
      active_seconds: Math.max(0, duration - paused - discardedIdle),
    },
  };
}

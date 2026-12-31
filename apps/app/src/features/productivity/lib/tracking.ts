import { sessionSeconds, type RowOf } from '@lazy-breaker/core';

type Session = RowOf<'activity_sessions'>;

/** Kategori jadwal yang waktunya dicatat tanpa diminta (About #261); juga slug jenis kegiatannya. */
export const TRACKED_CATEGORY = 'belajar';

/** Mulai lebih awal sedikit dari jadwalnya tetap dihitung untuk jadwal itu. */
const EARLY_MS = 30 * 60_000;

/** Yang dicari pada catatan waktu: jadwalnya tidak punya kolom sendiri di sana, jadi namanya. */
export interface Tracked {
  title: string;
  start: Date;
}

/** Catatan waktu ini milik jadwal itu: tanpa tugas, namanya sama, dan mulainya di sekitar jamnya. */
export function belongsTo(session: Session, { title, start }: Tracked): boolean {
  return (
    session.card_id === null &&
    session.note === title.trim() &&
    Date.parse(session.started_at) >= start.getTime() - EARLY_MS
  );
}

/** Detik yang sudah tersimpan dari sesi yang cocok; yang masih berjalan dihitung terpisah. */
export function savedSeconds(
  sessions: readonly Session[],
  now: Date,
  matches: (session: Session) => boolean,
): number {
  return sessions
    .filter((s) => s.ended_at !== null && matches(s))
    .reduce((sum, s) => sum + sessionSeconds(s, now), 0);
}

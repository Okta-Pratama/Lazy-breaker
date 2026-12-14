import { finishSessionPatch, type PomodoroConfig, type RowOf } from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';

type Session = RowOf<'activity_sessions'>;

export interface StartInput {
  spaceId: string;
  deviceId: string | null;
  activityTypeId: string;
  cardId: string | null;
  pomodoro: boolean;
  note?: string | null;
}

/**
 * Sesi timer ditulis saat MULAI (ended_at kosong), berbeda dari Sesi Membaca, supaya perangkat lain
 * melihat sesi yang berjalan dan index unik server menjaga "satu sesi berjalan".
 */
export function startSession(repo: Repository<'activity_sessions'>, input: StartInput, now: Date) {
  return repo.create({
    space_id: input.spaceId,
    device_id: input.deviceId,
    activity_type_id: input.activityTypeId,
    card_id: input.cardId,
    book_id: null,
    whiteboard_id: null,
    source: input.pomodoro ? 'pomodoro' : 'timer',
    started_at: now.toISOString(),
    ended_at: null,
    paused_seconds: 0,
    active_seconds: null,
    note: input.note?.trim() ? input.note.trim().slice(0, 500) : null,
    focus_rating: null,
    idle_seconds: 0,
    idle_kept_seconds: 0,
  });
}

/** Lanjut dari jeda: lama jeda ditambahkan ke `paused_seconds` (tersinkron). */
export function resumeSession(
  repo: Repository<'activity_sessions'>,
  session: Session,
  pausedAt: string,
  now: Date,
) {
  const extra = Math.max(0, Math.floor((now.getTime() - Date.parse(pausedAt)) / 1000));
  return repo.update(session.id, { paused_seconds: session.paused_seconds + extra });
}

export interface FinishDetails {
  endedAt: Date;
  pausedAt: string | null;
  pomodoro: PomodoroConfig;
  activityTypeId?: string;
  note?: string | null;
  focusRating?: number | null;
}

export function finishSession(
  repo: Repository<'activity_sessions'>,
  session: Session,
  details: FinishDetails,
) {
  const patch = finishSessionPatch(session, {
    endedAt: details.endedAt,
    pausedAt: details.pausedAt,
    ...(session.source === 'pomodoro' ? { pomodoro: details.pomodoro } : {}),
  });
  return repo.update(session.id, {
    ...patch,
    idle_seconds: session.idle_seconds,
    idle_kept_seconds: session.idle_kept_seconds,
    ...(details.activityTypeId ? { activity_type_id: details.activityTypeId } : {}),
    ...(details.note !== undefined ? { note: details.note } : {}),
    ...(details.focusRating !== undefined ? { focus_rating: details.focusRating } : {}),
  });
}

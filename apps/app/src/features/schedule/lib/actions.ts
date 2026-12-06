import type { DeletePlan, EditPlan, ExceptionInput, Occurrence, RowOf } from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';

export interface ScheduleRepos {
  events: Repository<'events'>;
  exceptions: Repository<'event_exceptions'>;
}

export type CheckinStatus = RowOf<'checkins'>['status'];

/** Baris check-in untuk sebuah kejadian; id deterministik dari kunci alami (aman lintas perangkat). */
export function checkinInput(occurrence: Occurrence, status: CheckinStatus, nowIso: string) {
  const source: RowOf<'checkins'>['source'] =
    occurrence.kind === 'prayer' ? 'prayer' : occurrence.kind === 'sleep' ? 'sleep' : 'event';
  return {
    source,
    event_id: occurrence.eventId ?? null,
    prayer: occurrence.prayer ?? null,
    occurrence_date: occurrence.date,
    status,
    checked_at: nowIso,
    note: null,
  };
}

async function writeException(repos: ScheduleRepos, input: ExceptionInput) {
  await repos.exceptions.create({ ...input, note: null });
}

export async function applyEditPlan(repos: ScheduleRepos, plan: EditPlan): Promise<void> {
  for (const u of plan.updates) await repos.events.update(u.id, u.patch);
  for (const { id, ...fields } of plan.creates) await repos.events.create(fields, { id });
  if (plan.exception) await writeException(repos, plan.exception);
}

/**
 * Soft delete tidak memicu FK cascade, jadi langkah Rangkaian Rutinitas milik event yang dihapus
 * ikut dihapus di sini (`steps` = semua langkah yang masih hidup).
 */
export async function applyDeletePlan(
  repos: ScheduleRepos,
  plan: DeletePlan,
  steps: readonly RowOf<'events'>[],
): Promise<void> {
  for (const u of plan.updates) await repos.events.update(u.id, u.patch);
  for (const id of plan.deleteIds) {
    for (const step of steps) {
      if (step.anchor_event_id === id) await repos.events.softDelete(step.id);
    }
    await repos.events.softDelete(id);
  }
  if (plan.exception) await writeException(repos, plan.exception);
}

import {
  newId,
  planRecurringEdit,
  type EditPlan,
  type EditScope,
  type EventPatch,
  type RowOf,
  type SyncTableName,
} from '@lazy-breaker/core';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useGuardSettings, useSaveEventSound, type EventSound } from '@/app/data/guard-settings';
import { Page } from '@/shared/Page';
import { useBackState } from '@/shared/use-back-to';
import { useUndoableAction } from '@/shared/use-undoable';
import { TrailPicture } from '@/shared/pictures/TrailPicture';
import { applyEditPlan, type ScheduleRepos } from '../lib/actions';
import { changedFields, eventToDraft, type EventDraft } from '../lib/draft';
import { findOccurrence } from '../lib/find-occurrence';
import type { ScheduleContext, ScheduleRows } from '../lib/hooks';
import { DraftEditor } from './DraftEditor';
import { ScopeSheet } from './ScopeSheet';

const TIME_ONLY = new Set(['start_time', 'duration_minutes']);

/** Formulir ubah. Pulangnya ke halaman yang membukanya: detail jadwal, kalender, atau Hari Ini. */
export function EditSchedule({
  event,
  rows,
  ctx,
  repos,
}: {
  event: RowOf<'events'>;
  rows: ScheduleRows;
  ctx: ScheduleContext;
  repos: ScheduleRepos | null;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const origin = useBackState();
  const settings = useGuardSettings();
  const saveSound = useSaveEventSound();
  const undoable = useUndoableAction();
  // Tanggalnya tidak boleh berganti sendiri selagi formulirnya terbuka.
  const [day] = useState(
    () =>
      findOccurrence(event, rows, ctx, new Date(), params.get('date'))?.date ?? event.start_date,
  );
  const [pending, setPending] = useState<{ patch: EventPatch; sound: EventSound | null } | null>(
    null,
  );
  const [failed, setFailed] = useState(false);
  const self = `/schedule/${event.id}?date=${day}`;
  const back = origin ?? { back: self };

  const close = (to = back.back) => void navigate(to, { replace: true, state: back.origin });

  async function write(plan: EditPlan, sound: EventSound | null) {
    if (!repos) return;
    const tables: SyncTableName[] = ['events', 'event_exceptions'];
    if (sound) tables.push('user_settings');
    // "Ini dan berikutnya" membuat jadwal baru: suaranya ikut, yang lama tidak berubah.
    const series = plan.creates.find((c) => c.kind !== 'step')?.id;
    await undoable(t('schedule.changed'), tables, async () => {
      await applyEditPlan(repos, plan);
      if (sound) await saveSound([series ?? event.id], sound);
    });
    close(series && back.back === self ? `/schedule/${series}?date=${day}` : undefined);
  }

  async function save(draft: EventDraft, before: EventDraft) {
    const patch = changedFields(before, draft);
    const sound = draft.sound === before.sound ? null : draft.sound;
    if (Object.keys(patch).length === 0 && sound === null) close();
    else if (event.rrule !== null && Object.keys(patch).length > 0) setPending({ patch, sound });
    else await write({ updates: [{ id: event.id, patch }], creates: [], exception: null }, sound);
  }

  function pickScope(scope: EditScope) {
    if (!pending) return;
    setPending(null);
    setFailed(false);
    const { patch: change, sound } = pending;
    const steps = rows.events.filter((e) => e.anchor_event_id === event.id);
    const id = () => newId(Date.now());
    const plan = planRecurringEdit({ event, steps, date: day, scope, change, newId: id });
    const own = settings?.autoSilence.events[event.id];
    // Jadwal baru tidak mewarisi suara yang dipilih untuk jadwal lama, jadi disalin.
    write(plan, sound ?? (plan.creates.length > 0 && own ? own : null)).catch((error: unknown) => {
      console.error('Perubahan jadwal gagal', error);
      setFailed(true);
    });
  }

  if (!settings) return null;
  return (
    <Page
      picture={<TrailPicture />}
      title={t(event.kind === 'sleep' ? 'schedule.sleepTitle' : 'schedule.detail.editTitle')}
      backTo={back.back}
      backState={back.origin}
    >
      <DraftEditor
        initial={eventToDraft(event, settings.autoSilence.events[event.id])}
        rows={rows}
        ctx={ctx}
        replacesId={event.id}
        day={day}
        onSubmit={save}
        onCancel={() => close()}
      >
        {failed ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t('schedule.form.saveFailed')}
          </p>
        ) : null}
      </DraftEditor>
      <ScopeSheet
        open={pending !== null}
        mode="edit"
        // Suara disimpan per jadwal, tidak bisa untuk satu kejadian saja.
        allowThis={
          pending?.sound === null && Object.keys(pending.patch).every((key) => TIME_ONLY.has(key))
        }
        onPick={pickScope}
        onClose={() => setPending(null)}
      />
    </Page>
  );
}

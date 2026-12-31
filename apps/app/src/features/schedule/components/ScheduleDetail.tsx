import { detectConflicts, planRecurringDelete, type RowOf } from '@lazy-breaker/core';
import { Button, ConfirmDialog, Section } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Page } from '@/shared/Page';
import { TrailPicture } from '@/shared/pictures/TrailPicture';
import { useBackState, type BackState } from '@/shared/use-back-to';
import { useUndoable } from '@/shared/use-undoable';
import { applyDeletePlan, type ScheduleRepos } from '../lib/actions';
import { describeRepeat, describeWhen, HOURS_CLASS, occurrenceWhen } from '../lib/describe';
import { findOccurrence } from '../lib/find-occurrence';
import {
  canCheckIn,
  checkinIndex,
  computeAll,
  useNow,
  type ScheduleContext,
  type ScheduleRows,
} from '../lib/hooks';
import { currentLocalDay, daysRange } from '../lib/time';
import { ConflictList } from './ConflictList';
import { MarkOccurrence } from './MarkOccurrence';
import { ScheduleFacts } from './ScheduleFacts';
import { ScopeSheet } from './ScopeSheet';

/** Halaman satu jadwal: kapan, apa yang terjadi, dan tombol untuk mengubahnya. */
export function ScheduleDetail({
  event,
  rows,
  ctx,
  repos,
  onLeave,
}: {
  event: RowOf<'events'>;
  rows: ScheduleRows;
  ctx: ScheduleContext;
  repos: ScheduleRepos | null;
  /** Jadwalnya sedang dihapus; `null` bila gagal. */
  onLeave: (event: RowOf<'events'> | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const origin = useBackState();
  const home = origin?.back ?? '/schedule';
  const now = useNow(60_000);
  const undoable = useUndoable();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);

  const date = params.get('date');
  const occurrence = useMemo(
    () => findOccurrence(event, rows, ctx, now, date),
    [event, rows, ctx, now, date],
  );
  const conflicts = useMemo(() => {
    const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = daysRange(today, ctx.settings.conflictLookaheadDays, ctx.timeZone, ctx.dayStart);
    return detectConflicts(computeAll(rows, ctx, range)).filter((c) =>
      [c.a.eventId, c.b.eventId].includes(event.id),
    );
  }, [event.id, rows, ctx, now]);

  const when = occurrence ? occurrenceWhen(occurrence, ctx.timeZone, locale, t) : null;
  const day = occurrence?.date ?? event.start_date;
  const recurring = event.rrule !== null;
  const isStep = event.kind === 'step';
  const steps = rows.events.filter((e) => e.kind === 'step');
  const ownSteps = steps
    .filter((s) => s.anchor_event_id === event.id)
    .sort((a, b) => (a.chain_order ?? 0) - (b.chain_order ?? 0));
  const partOf = rows.events.find((e) => e.id === event.anchor_event_id);
  const self = `/schedule/${event.id}?date=${day}`;
  const here: BackState = { back: self, origin };

  async function remove(scope: 'this' | 'following' | 'all') {
    setAsking(false);
    if (!repos) return;
    setFailed(false);
    onLeave(event);
    const plan = planRecurringDelete(event, day, scope);
    try {
      await undoable(event.title, ['events', 'event_exceptions'], () =>
        applyDeletePlan(repos, plan, steps),
      );
      void navigate(home, { replace: true, state: origin?.origin });
    } catch (error) {
      console.error('Jadwal gagal dihapus', error);
      onLeave(null);
      setFailed(true);
    }
  }

  return (
    <Page
      title={event.title}
      picture={<TrailPicture />}
      backTo={home}
      backState={origin?.origin}
      above={when?.day}
      description={
        <>
          <span className={HOURS_CLASS}>{when ? when.hours : describeWhen(event, locale, t)}</span>
          {recurring && occurrence ? (
            <span className="block">{describeRepeat(event, locale, t)}</span>
          ) : null}
        </>
      }
      actions={
        <>
          <Button variant="ghost" className="text-destructive" onClick={() => setAsking(true)}>
            {t('schedule.detail.delete')}
          </Button>
          {isStep ? null : (
            <Button asChild variant="outline">
              <Link to={`${self}&edit=1`} state={here} replace>
                {t('schedule.detail.edit')}
              </Link>
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-6">
          {occurrence && occurrence.start <= now && canCheckIn(occurrence, ctx) ? (
            <MarkOccurrence
              occurrence={occurrence}
              checkin={checkinIndex(rows.checkins).get(occurrence.key)}
            />
          ) : null}
          <ScheduleFacts
            event={event}
            occurrence={occurrence}
            steps={ownSteps}
            partOf={partOf}
            day={day}
            state={here}
          />
          {failed ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {t('schedule.detail.deleteFailed')}
            </p>
          ) : null}
        </div>
        {conflicts.length > 0 ? (
          <Section id="own-conflicts" title={t('schedule.conflicts.draftTitle')}>
            <ConflictList conflicts={conflicts} prayers={[]} timeZone={ctx.timeZone} />
          </Section>
        ) : null}
      </div>

      <ScopeSheet
        open={asking && recurring}
        mode="delete"
        allowThis
        onPick={(scope) => void remove(scope)}
        onClose={() => setAsking(false)}
      />
      <ConfirmDialog
        open={asking && !recurring}
        onOpenChange={setAsking}
        title={t('schedule.detail.deleteTitle', { title: event.title })}
        description={
          ownSteps.length > 0
            ? t('schedule.detail.deleteWithSteps')
            : t('schedule.detail.deleteDescription')
        }
        confirmLabel={t('schedule.detail.delete')}
        cancelLabel={t('schedule.form.cancel')}
        destructive
        onConfirm={() => void remove('all')}
      />
    </Page>
  );
}

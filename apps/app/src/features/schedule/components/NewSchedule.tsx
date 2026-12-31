import type { SyncTableName } from '@lazy-breaker/core';
import { suggestedStart } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useSaveEventSound } from '@/app/data/guard-settings';
import { Page } from '@/shared/Page';
import { startOf, useBackState, type BackState } from '@/shared/use-back-to';
import { useUndoableAction } from '@/shared/use-undoable';
import { TrailPicture } from '@/shared/pictures/TrailPicture';
import type { ScheduleRepos } from '../lib/actions';
import { backToDay } from '../lib/calendar-address';
import { draftToFields, newDraft, newSleepDraft, type EventDraft } from '../lib/draft';
import { firstDay } from '../lib/find-occurrence';
import type { ScheduleContext, ScheduleRows } from '../lib/hooks';
import { dayFromParams, prefillFromParams } from '../lib/prefill';
import { currentLocalDay, formatDay } from '../lib/time';
import { DraftEditor } from './DraftEditor';

/** Satu formulir untuk semua jadwal; `sleep`: jam tidur, yang isiannya hanya dua jam. */
export function NewSchedule({
  sleep,
  rows,
  ctx,
  repos,
}: {
  sleep: boolean;
  rows: ScheduleRows;
  ctx: ScheduleContext;
  repos: ScheduleRepos | null;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const origin = useBackState() ?? { back: '/schedule' };
  const saveSound = useSaveEventSound();
  const undoable = useUndoableAction();
  const [openedAt] = useState(() => new Date());
  const today = currentLocalDay(openedAt, ctx.timeZone, ctx.dayStart);
  const [initial] = useState(() => {
    if (sleep) {
      return newSleepDraft({ title: t('schedule.categories.tidur'), today, ...ctx.sleepDraft });
    }
    const start = suggestedStart(openedAt, ctx.timeZone, dayFromParams(params));
    return prefillFromParams(params, newDraft(start, ctx.settings.defaultReminderOffsets));
  });
  // Dihitung sekali: jadwal yang baru disimpan di sini tidak boleh membuka formulir ubahnya.
  const [slept] = useState(() =>
    sleep ? rows.events.find((e) => e.kind === 'sleep' && e.is_active) : undefined,
  );
  // Jam tidur cukup satu; yang sudah ada diubah, bukan ditambah lagi (T4).
  if (slept) return <Navigate replace to={`/schedule/${slept.id}?edit=1`} state={origin} />;

  const inner: BackState = { back: '/schedule/new', origin };

  async function create(draft: EventDraft) {
    if (!repos) return;
    const { sound } = draft;
    const tables: SyncTableName[] = sound === 'auto' ? ['events'] : ['events', 'user_settings'];
    const fields = draftToFields(draft, ctx.timeZone);
    const sync = { id: '', user_id: '', created_at: '', updated_at: '', deleted_at: null };
    const day = firstDay({ ...fields, ...sync }, ctx);
    const message = sleep
      ? t('schedule.sleepSaved')
      : day === today
        ? t('schedule.addedToday')
        : t('schedule.addedTo', { day: formatDay(day, i18n.language, 'medium') });
    await undoable(message, tables, async () => {
      const row = await repos.events.create(fields);
      if (sound !== 'auto') await saveSound([row.id], sound);
    });
    void navigate(origin.saved ?? backToDay(startOf(origin), day, today), { replace: true });
  }

  return (
    <Page
      picture={<TrailPicture />}
      title={t(sleep ? 'schedule.sleepTitle' : 'schedule.newTitle')}
      backTo={origin.back}
      backState={origin.origin}
    >
      <DraftEditor
        initial={initial}
        rows={rows}
        ctx={ctx}
        onSubmit={create}
        onCancel={() => void navigate(origin.back, { state: origin.origin })}
        {...(sleep
          ? {}
          : { onSleep: () => void navigate('/schedule/new?kind=sleep', { state: inner }) })}
      >
        {sleep ? null : (
          <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground">
            {t('schedule.others')}
            <Button
              asChild
              variant="link"
              size="link"
              className="my-0 underline underline-offset-4"
            >
              <Link to="/schedule/new?kind=sleep" state={inner}>
                {t('schedule.sleepTitle')}
              </Link>
            </Button>
            <Button
              asChild
              variant="link"
              size="link"
              className="my-0 underline underline-offset-4"
            >
              <Link to="/schedule/new?kind=chain" state={inner}>
                {t('schedule.steps.before')}
              </Link>
            </Button>
          </p>
        )}
      </DraftEditor>
    </Page>
  );
}

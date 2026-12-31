import { dueStatus, type RowOf } from '@lazy-breaker/core';
import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatDueParts } from '../lib/format';
import { useDayOptions } from '../lib/hooks';
import { useDayTasks } from '../lib/use-day-tasks';
import { useNow } from '../lib/use-now';

/** "2 dari 5 selesai", lalu tugas yang paling dulu perlu dikerjakan. */
export function TodayCount({ id, spaceId }: { id: string; spaceId?: string }) {
  const { t } = useTranslation();
  const tasks = useDayTasks(spaceId);
  if (!tasks) return <Skeleton className="h-24 w-full max-w-80" aria-busy="true" />;
  const done = tasks.done.length;
  const total = done + tasks.open.length;
  const next = tasks.open[0];
  return (
    <>
      <p className="text-sm text-muted-foreground">
        {t(spaceId ? 'focus.climb.teamToday' : 'focus.climb.today')}
      </p>
      {total === 0 ? (
        <h2 id={id} className="mt-1 text-2xl leading-tight font-semibold tracking-tight">
          {t('focus.climb.none')}
        </h2>
      ) : (
        <h2
          id={id}
          className="mt-0.5 text-[2.125rem] leading-[1.2] font-semibold tracking-tight lg:text-[2.75rem]"
        >
          {t('focus.climb.count', { done, total })}
        </h2>
      )}
      <p className="mt-1 text-sm text-pretty wrap-break-word text-muted-foreground">
        {next ? <Next card={next} /> : total > 0 ? t('focus.climb.allDone') : null}
        {total === 0 && !spaceId ? t('focus.climb.noneHint') : null}
      </p>
    </>
  );
}

function Next({ card }: { card: RowOf<'cards'> }) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const options = useDayOptions();
  const status = options ? dueStatus(card.due_at, now, options) : null;
  if (status === 'overdue') return t('focus.climb.nextLate', { title: card.title });
  if (status === 'today' && card.due_at && options) {
    const { time } = formatDueParts(card.due_at, options.timeZone, i18n.language);
    return t('focus.climb.nextBefore', { title: card.title, time });
  }
  return t('focus.climb.next', { title: card.title });
}

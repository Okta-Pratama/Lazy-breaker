import { groupTimeLog, productiveDay } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDayOptions } from '../lib/hooks';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';

/** Jumlah waktu fokus hari ini, sebaris; rinciannya ada di Catatan waktu. */
export function TodayFocus() {
  const { t } = useTranslation();
  const sessions = useMySessions();
  const options = useDayOptions();
  const now = useNow();
  const today = useMemo(() => {
    if (!sessions || !options) return undefined;
    const day = productiveDay(now, options);
    return groupTimeLog(sessions, options, now).find((d) => d.day === day) ?? null;
  }, [sessions, options, now]);
  if (today === undefined) return null;
  return (
    <section
      aria-labelledby="today-focus"
      className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1"
    >
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id="today-focus" className="text-base font-semibold tracking-tight">
          {t('focus.log.todayTitle')}
        </h2>
        <p className="tabular-nums">
          {today ? formatSpent(today.seconds, t) : t('focus.log.nothingToday')}
        </p>
      </div>
      <Button
        asChild
        variant="ghost"
        className="-mx-2 gap-1 px-2 font-normal text-muted-foreground"
      >
        <Link to="/focus/log" aria-label={t('focus.log.open')}>
          {t('focus.log.title')}
          <ChevronRight aria-hidden="true" strokeWidth={1.75} />
        </Link>
      </Button>
    </section>
  );
}

import { groupTimeLog, productiveDay } from '@lazy-breaker/core';
import { Button, ListRow, Section } from '@lazy-breaker/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useDayOptions } from '../lib/hooks';
import { useSessionNames } from '../lib/session-names';
import { formatSpent } from '../lib/spent';
import { useNow } from '../lib/use-now';
import { useMySessions } from '../lib/use-stats';

const RECENT = 3;

/** Jumlah waktu fokus hari ini dan yang terakhir dikerjakan; selebihnya ada di Catatan waktu. */
export function TodayFocus() {
  const { t } = useTranslation();
  const sessions = useMySessions();
  const names = useSessionNames();
  const options = useDayOptions();
  const now = useNow();
  const today = useMemo(() => {
    if (!sessions || !options) return undefined;
    const day = productiveDay(now, options);
    return groupTimeLog(sessions, options, now).find((d) => d.day === day) ?? null;
  }, [sessions, options, now]);
  if (today === undefined || !names) return null;
  return (
    <Section
      id="today-focus"
      title={t('focus.log.todayTitle')}
      action={
        <Button asChild variant="link" size="link">
          <Link to="/focus/log">{t('focus.log.open')}</Link>
        </Button>
      }
    >
      {today ? (
        <>
          <p className="py-1 text-base font-medium tabular-nums">{formatSpent(today.seconds, t)}</p>
          <ul className="divide-y">
            {today.entries.slice(0, RECENT).map((session) => (
              <ListRow
                key={session.id}
                title={names(session).title}
                trailing={formatSpent(session.active_seconds ?? 0, t)}
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="py-3 text-sm text-muted-foreground">{t('focus.log.nothingToday')}</p>
      )}
    </Section>
  );
}

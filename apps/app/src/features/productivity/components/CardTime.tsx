import { sessionSeconds, type RowOf } from '@lazy-breaker/core';
import { ListRow } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Fold } from '@/shared/Fold';
import { useAllTypes } from '../lib/hooks';
import { formatSpent } from '../lib/spent';

const SHORT_LIST = 3;

/** Kapan saja tugas ini dikerjakan (baca saja; diubah lewat catatan waktu di tab Fokus). */
export function CardTime({
  sessions,
  timeZone,
}: {
  sessions: RowOf<'activity_sessions'>[];
  timeZone: string;
}) {
  const { t, i18n } = useTranslation();
  const types = useAllTypes();
  const [showAll, setShowAll] = useState(false);
  const now = new Date();
  const sorted = [...sessions].sort((a, b) => b.started_at.localeCompare(a.started_at));
  const hidden = showAll || sorted.length <= SHORT_LIST + 1 ? 0 : sorted.length - SHORT_LIST;
  const total = sorted.reduce((sum, s) => sum + sessionSeconds(s, now), 0);
  const format = new Intl.DateTimeFormat(i18n.language, {
    timeZone,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return (
    <section aria-labelledby="card-time-history">
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h3 id="card-time-history" className="text-sm font-medium">
          {t('focus.log.cardHistory')}
        </h3>
        {sessions.length > 0 ? (
          <span className="text-sm text-muted-foreground tabular-nums">
            {t('focus.log.dayTotal', { time: formatSpent(total, t) })}
          </span>
        ) : null}
      </div>
      {sessions.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('focus.card.noTime')}</p>
      ) : null}
      <ul>
        {sorted.slice(0, sorted.length - hidden).map((s) => (
          <ListRow
            key={s.id}
            compact
            title={[
              format.format(new Date(s.started_at)),
              types?.find((type) => type.id === s.activity_type_id)?.name,
            ]
              .filter(Boolean)
              .join(', ')}
            trailing={
              s.ended_at === null
                ? t('focus.log.runningCard')
                : formatSpent(sessionSeconds(s, now), t)
            }
          />
        ))}
      </ul>
      {hidden > 0 ? (
        <Fold open={false} onToggle={() => setShowAll(true)}>
          {t('today.showMore', { count: hidden })}
        </Fold>
      ) : null}
    </section>
  );
}

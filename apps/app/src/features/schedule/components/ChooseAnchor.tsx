import type { LocalDay, RowOf } from '@lazy-breaker/core';
import { EmptyState, ListRow, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { ChevronRight, Footprints } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Page } from '@/shared/Page';
import { useBackState, type BackState } from '@/shared/use-back-to';
import { describeRepeat } from '../lib/describe';
import { formatDay, formatWallClock } from '../lib/time';

/** Persiapan dihitung mundur dari jadwal lain, jadi jadwal itu dipilih dulu (03 §3.3). */
export function ChooseAnchor({
  events,
  today,
}: {
  events: readonly RowOf<'events'>[];
  today: LocalDay;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const navigate = useNavigate();
  const origin = useBackState() ?? { back: '/schedule' };
  const here: BackState = { back: '/schedule/new?kind=chain', origin };
  const anchors = events
    .filter(
      (e) =>
        e.is_active &&
        e.kind !== 'step' &&
        e.kind !== 'sleep' &&
        !e.all_day &&
        // Yang sudah lewat tidak perlu disiapkan lagi.
        (e.rrule === null ? e.start_date : (e.until_date ?? today)) >= today,
    )
    .sort(
      (a, b) =>
        (a.start_time ?? '').localeCompare(b.start_time ?? '') || a.title.localeCompare(b.title),
    );
  return (
    <Page
      title={t('schedule.steps.choose')}
      description={t('schedule.steps.explain')}
      backTo={origin.back}
      backState={origin.origin}
    >
      {anchors.length === 0 ? (
        <EmptyState
          icon={Footprints}
          title={t('schedule.steps.noAnchor')}
          description={t('schedule.steps.noAnchorHint')}
          action={{
            label: t('schedule.newTitle'),
            onClick: () => void navigate('/schedule/new', { state: origin.origin ?? origin }),
          }}
        />
      ) : (
        <ul className="max-w-2xl divide-y border-y">
          {anchors.map((e) => {
            const steps = events.filter((s) => s.anchor_event_id === e.id).length;
            return (
              <ListRow
                key={e.id}
                lead={e.start_time ? formatWallClock(e.start_time, locale) : ''}
                title={
                  <Link to={`/schedule/routine/${e.id}`} state={here} className={ROW_LINK_CLASS}>
                    {e.title}
                  </Link>
                }
                note={[
                  e.rrule ? describeRepeat(e, locale, t) : formatDay(e.start_date, locale),
                  ...(steps > 0 ? [t('schedule.steps.count', { count: steps })] : []),
                ].join(', ')}
                control={
                  <ChevronRight
                    aria-hidden="true"
                    className="size-[18px] text-muted-foreground"
                    strokeWidth={1.75}
                  />
                }
              />
            );
          })}
        </ul>
      )}
    </Page>
  );
}

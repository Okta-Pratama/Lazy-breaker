import type { FocusPeriod } from '@lazy-breaker/core';
import { Button, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import type { BackState } from '@/shared/use-back-to';
import type { Stats } from '../lib/use-stats';

const BACK: BackState = { back: '/focus/stats' };

/** Waktunya dipakai untuk apa saja, dibandingkan dengan jenis yang paling lama. */
export function FocusTypes({ stats, period }: { stats: Stats; period: FocusPeriod }) {
  const { t, i18n } = useTranslation();
  const typeOf = new Map(stats.types.map((type) => [type.id, type]));
  const most = Math.max(1, ...period.byType.map(({ minutes }) => minutes));
  return (
    <Section
      id="focus-types"
      title={t('focus.stats.typesTitle')}
      action={
        <Button asChild variant="link" size="link" className="px-0">
          <Link to="/focus/log" state={BACK}>
            {t('focus.log.title')}
          </Link>
        </Button>
      }
    >
      <ul className="grid grid-cols-[fit-content(45%)_minmax(1.5rem,1fr)_auto] gap-x-4">
        {period.byType.map(({ typeId, minutes }) => {
          const type = typeOf.get(typeId);
          const weight = type?.is_productive ? type.weight : 0;
          return (
            <li key={typeId} className="col-span-3 grid grid-cols-subgrid items-center py-2.5">
              <span className="min-w-0 leading-snug wrap-break-word">
                {type?.name ?? t('focus.log.untitled')}
                {weight === 1 ? null : (
                  <span className="block text-sm text-muted-foreground">
                    {weight > 0
                      ? t('focus.stats.weight', {
                          percent: Math.round(weight * 100).toLocaleString(i18n.language),
                        })
                      : t('focus.stats.notCounted')}
                  </span>
                )}
              </span>
              <span aria-hidden="true">
                <span
                  className="block h-2 min-w-1 rounded-sm bg-plant-leaf"
                  style={{ width: `${String((minutes / most) * 100)}%` }}
                />
              </span>
              <span className="text-right text-sm tabular-nums">{formatMinutes(minutes, t)}</span>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CoachRow } from '@/features/coach';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import { FocusGarden } from '../components/FocusGarden';
import { FocusHoursChart } from '../components/FocusHoursChart';
import { FocusMap } from '../components/FocusMap';
import { FocusTypes } from '../components/FocusTypes';
import { LogExport } from '../components/LogExport';
import { PeriodSummary } from '../components/PeriodSummary';
import { ScoreParts } from '../components/ScoreParts';
import { StatsIntro } from '../components/StatsIntro';
import { TargetSection } from '../components/TargetSection';
import { STATS_PERIODS, type StatsPeriod } from '../lib/stats-periods';
import { useStats } from '../lib/use-stats';

const BACK: BackState = { back: '/focus/stats' };
const COLUMNS =
  'grid grid-cols-[minmax(0,1fr)_21rem] items-start gap-x-14 xl:grid-cols-[minmax(0,1fr)_24rem]';
const STACK = 'flex min-w-0 flex-col gap-10';

/** Perkembangan (About #226, #268): kebun fokus tujuh hari, untuk apa saja, targetnya, lalu polanya. */
export function Component() {
  const { t } = useTranslation();
  const stats = useStats();
  const [shown, setShown] = useState<StatsPeriod>('recent');
  const tabsInHeader = useMediaQuery('(min-width: 48rem)');
  const columns = useMediaQuery('(min-width: 64rem)');
  const empty = stats?.sessions.length === 0;
  const period = stats?.[shown];

  const tabs =
    stats && !empty ? (
      <ChoiceGroup
        variant="tabs"
        name="stats-period"
        legend={t('focus.stats.period')}
        options={STATS_PERIODS.map((value) => ({ value, labelKey: `focus.stats.${value}` }))}
        value={shown}
        onChange={setShown}
      />
    ) : null;

  const page = () => {
    if (!stats || !period) {
      return <Skeleton className="h-48 w-full rounded-xl" aria-busy="true" />;
    }
    const target = <TargetSection stats={stats} />;
    if (empty) {
      const coach = (
        <ul className="border-y">
          <CoachRow back={BACK} />
        </ul>
      );
      return (
        <div className={columns ? COLUMNS : STACK}>
          <StatsIntro />
          <div className={STACK}>
            {target}
            {coach}
          </div>
        </div>
      );
    }
    const types = period.byType.length > 0 ? <FocusTypes stats={stats} period={period} /> : null;
    const patterns = (
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-12 gap-y-10 @2xl:grid-cols-2">
          <FocusMap stats={stats} />
          <FocusHoursChart stats={stats} />
        </div>
      </div>
    );
    const score = <ScoreParts stats={stats} />;
    const more = (
      <ul className="divide-y border-y">
        <CoachRow back={BACK} />
        <LogExport stats={stats} />
      </ul>
    );
    return (
      <div className={STACK}>
        {tabsInHeader ? null : tabs}
        <PeriodSummary stats={stats} shown={shown} period={period} />
        {types ? <FocusGarden key={shown} stats={stats} period={period} /> : null}
        {/* Urutan di HP beda dari urutan kolomnya, jadi susunannya dipilih di sini, bukan lewat CSS:
            urutan baca dan tombol Tab harus sama dengan yang terlihat. */}
        {columns ? (
          <div className={COLUMNS}>
            <div className={STACK}>
              {types}
              {patterns}
            </div>
            <div className={STACK}>
              {target}
              {score}
              {more}
            </div>
          </div>
        ) : (
          <>
            {types}
            {target}
            {score}
            {patterns}
            {more}
          </>
        )}
      </div>
    );
  };

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        title={t('nav.stats')}
        actions={
          <>
            {tabsInHeader ? tabs : null}
            <Button asChild variant="ghost" size="icon" className="-mr-3">
              <Link
                to="/settings/focus"
                state={BACK}
                aria-label={t('settings.open', { name: t('settings.sections.focus') })}
              >
                <Settings2 aria-hidden="true" strokeWidth={1.75} />
              </Link>
            </Button>
          </>
        }
      />
      <div className="mt-6">{page()}</div>
    </div>
  );
}

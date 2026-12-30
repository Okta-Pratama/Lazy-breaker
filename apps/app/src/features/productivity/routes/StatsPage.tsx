import { Button, Section, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { CoachSummary } from '@/features/coach';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { FocusHoursChart } from '../components/FocusHoursChart';
import { FocusMap } from '../components/FocusMap';
import { LogExport } from '../components/LogExport';
import { PeriodSummary } from '../components/PeriodSummary';
import { ScoreParts } from '../components/ScoreParts';
import { StatsIntro } from '../components/StatsIntro';
import { TargetSection } from '../components/TargetSection';
import { useStats } from '../lib/use-stats';

const BACK: BackState = { back: '/focus/stats' };
const COLUMNS =
  'mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14';

/** Perkembangan (About #226): berapa lama fokus, sudah sampai mana targetnya, lalu polanya. */
export function Component() {
  const { t } = useTranslation();
  const stats = useStats();
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        title={t('nav.stats')}
        actions={
          <Button asChild variant="ghost" size="icon" className="-mr-3">
            <Link
              to="/settings/focus"
              state={BACK}
              aria-label={t('settings.open', { name: t('settings.sections.focus') })}
            >
              <Settings2 aria-hidden="true" strokeWidth={1.75} />
            </Link>
          </Button>
        }
      />
      {!stats ? (
        <Skeleton className="mt-6 h-48 w-full rounded-xl" aria-busy="true" />
      ) : stats.sessions.length === 0 ? (
        <div className={COLUMNS}>
          <StatsIntro />
          <div className="flex min-w-0 flex-col gap-10">
            <TargetSection stats={stats} />
            <CoachSummary />
          </div>
        </div>
      ) : (
        // Di HP: ringkasan, target, lalu polanya. Di PC targetnya jadi kolom kanan.
        <div className={`${COLUMNS} lg:grid-rows-[auto_1fr]`}>
          <div className="flex min-w-0 flex-col gap-10">
            <PeriodSummary stats={stats} />
          </div>
          <div className="flex min-w-0 flex-col gap-10 lg:row-span-2">
            <TargetSection stats={stats} />
            <CoachSummary />
            <Section id="focus-score" title={t('focus.stats.scoreTitle')}>
              <ScoreParts stats={stats} />
            </Section>
          </div>
          <div className="@container flex min-w-0 flex-col gap-10">
            <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 @2xl:grid-cols-2">
              <FocusMap stats={stats} />
              <FocusHoursChart stats={stats} />
            </div>
            <LogExport stats={stats} />
          </div>
        </div>
      )}
    </div>
  );
}

import { financeHistory, periodOf } from '@lazy-breaker/core';
import { Button, cn, ROW_LINK_CLASS, Section, Skeleton } from '@lazy-breaker/ui';
import { ChartColumn, Settings2, Split, Target } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { LinkRow } from '@/shared/LinkRows';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { FinancePanel } from '../components/FinancePanel';
import { GoalGauge } from '../components/GoalGauge';
import { HistoryRows } from '../components/HistoryRows';
import { MoveSheet, type MoveIntent } from '../components/MoveSheet';
import { PeriodLabel } from '../components/PeriodLabel';
import { PocketShelf, SharesPreview } from '../components/PocketShelf';
import { PocketSheet } from '../components/PocketSheet';
import { Prompts } from '../components/Prompts';
import { SeeAll } from '../components/SeeAll';
import { SetupForm } from '../components/SetupForm';
import { formatWhen, formatPeriod, formatRupiah } from '../lib/format';
import { sortGoals } from '../lib/goals';
import { useFinance, useFinanceRows } from '../lib/use-finance';
import { useSalaryQuestion } from '../lib/use-salary-question';

const BACK: BackState = { back: '/finance' };
const RECENT = 4;
const GOALS = 2;

/**
 * Keuangan (12 §5): aman dipakai per hari, rak toples, riwayat, lalu target. Tanpa kartu: bagiannya
 * dipisah judul, jarak, dan garis tipis (About #266).
 */
export function Component() {
  const { t, i18n } = useTranslation();
  const state = useFinance();
  const rows = useFinanceRows();
  const salary = useSalaryQuestion(state);
  const [move, setMove] = useState<MoveIntent | null>(null);

  if (!state || !rows) {
    return (
      <div className={PAGE_CLASS}>
        <PageHeader title={t('finance.title')} />
        <Skeleton className="mt-6 h-48 w-full rounded-xl" />
      </div>
    );
  }
  if (!state.settings.enabled) {
    return (
      <div className={PAGE_CLASS}>
        <PageHeader title={t('finance.title')} description={t('finance.subtitle')} />
        <SetupForm rows={rows} />
      </div>
    );
  }

  const { balances, daily, upcoming } = state;
  const untouched = Object.values(balances.pockets).every((b) => b.own === 0 && b.spent === 0);
  const waiting = balances.income === 0 && balances.general === 0 && untouched;
  const recent = financeHistory(state.rows, state.timeZone).slice(0, RECENT);
  const goals = sortGoals(state.goals.filter((g) => !g.goal.is_done)).slice(0, GOALS);
  const later = upcoming.reduce((sum, i) => sum + i.amount, 0);
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        title={t('finance.title')}
        description={
          <PeriodLabel
            period={state.period}
            daysLeft={state.settings.incomeType === 'fixed' ? state.daysLeft : null}
          />
        }
        actions={
          <Button asChild variant="ghost" size="icon" className="-mr-3">
            <Link
              to="/settings/finance"
              state={BACK}
              aria-label={t('settings.open', { name: t('settings.sections.finance') })}
            >
              <Settings2 aria-hidden="true" strokeWidth={1.75} />
            </Link>
          </Button>
        }
      />
      <div className="mt-8 flex flex-col gap-10">
        <FinancePanel state={state} salary={salary} />
        <Prompts state={state} salary={salary} onMove={setMove} />
        {waiting ? (
          <Section
            id="finance-shares"
            title={t('finance.home.willDivide')}
            className="w-full max-w-2xl"
          >
            <SharesPreview state={state} />
          </Section>
        ) : (
          <Section
            id="finance-remaining"
            title={t('finance.home.perPocket')}
            action={
              // Tanpa uang harian, totalnya sudah jadi angka besar di atas.
              daily.pockets.length > 0 ? (
                <span className="text-sm text-muted-foreground">
                  {t('finance.home.total')}{' '}
                  <span
                    className={cn(
                      'font-semibold tabular-nums',
                      balances.remaining < 0 ? 'text-destructive' : 'text-foreground',
                    )}
                  >
                    {formatRupiah(balances.remaining)}
                  </span>
                </span>
              ) : null
            }
          >
            <PocketShelf state={state} />
          </Section>
        )}
        {upcoming[0] ? (
          <p className="-mt-4 text-sm text-muted-foreground">
            {t('finance.home.upcoming', {
              amount: formatRupiah(later),
              period: formatPeriod(periodOf(upcoming[0].period_start, state.payday), i18n.language),
            })}
          </p>
        ) : null}
        <div
          className={cn(
            'grid grid-cols-[minmax(0,1fr)] items-start gap-10',
            recent.length > 0 && 'lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-16',
          )}
        >
          {recent.length > 0 ? (
            <Section
              id="finance-recent"
              title={t('finance.history.title')}
              action={<SeeAll to="/finance/history" />}
            >
              <HistoryRows
                state={state}
                entries={recent}
                back={BACK}
                when={(e) => formatWhen(e.day, state.today, i18n.language, t)}
                onMove={(existing) => setMove({ existing })}
              />
            </Section>
          ) : null}
          <div className={cn('flex min-w-0 flex-col gap-8', recent.length === 0 && 'max-w-2xl')}>
            {goals.length > 0 ? (
              <Section
                id="finance-goals"
                title={t('finance.goals.title')}
                action={<SeeAll to="/finance/goals" />}
              >
                <ul>
                  {goals.map((g) => (
                    <li key={g.goal.id}>
                      <GoalGauge
                        goal={g}
                        today={state.today}
                        label={
                          <Link to="/finance/goals" state={BACK} className={ROW_LINK_CLASS}>
                            {g.goal.name}
                          </Link>
                        }
                      />
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            <ul
              aria-label={t('finance.nav.more')}
              className="divide-y border-t [&>li>svg:first-child]:text-sky"
            >
              {goals.length > 0 ? null : (
                <LinkRow
                  to="/finance/goals"
                  back={BACK}
                  icon={Target}
                  title={t('finance.goals.title')}
                  note={t('finance.nav.goalsNote')}
                />
              )}
              <LinkRow
                to="/finance/rules"
                back={BACK}
                icon={Split}
                title={t('finance.rules.title')}
              />
              <LinkRow
                to="/finance/report"
                back={BACK}
                icon={ChartColumn}
                title={t('finance.report.title')}
              />
            </ul>
          </div>
        </div>
      </div>
      <PocketSheet state={state} onMove={setMove} />
      <MoveSheet state={state} intent={move} onClose={() => setMove(null)} />
    </div>
  );
}

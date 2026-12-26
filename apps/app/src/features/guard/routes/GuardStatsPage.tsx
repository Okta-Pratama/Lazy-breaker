import { addDays, zonedDateTimeToInstant } from '@lazy-breaker/core';
import { Button, Section, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { useNow } from '@/features/productivity';
import { formatMinutes } from '@/shared/format-minutes';
import { MainPanel } from '@/shared/MainPanel';
import { Page } from '@/shared/Page';
import { AllowanceRows } from '../components/AllowanceRows';
import { HowFreeTimeWorks } from '../components/HowFreeTimeWorks';
import { WeekStats } from '../components/WeekStats';
import { quotaSummary, usageStats } from '../lib/summary';
import { useGuardDay, useGuardRows } from '../lib/use-guard-data';

const DAYS = 7;
const TOP_APPS = 5;

/** Waktu Santai (04 §7): sisa hari ini, asal jatahnya, dan tujuh hari terakhir. */
export function Component() {
  const { t } = useTranslation();
  const native = usePlatform().guard.isSupported();
  const now = useNow(60_000);
  const rows = useGuardRows();
  const day = useGuardDay(now);
  const title = t('guard.stats.title');

  if (!rows || !day) {
    return (
      <Page title={title} backTo="/guard">
        <Skeleton className="h-48 w-full rounded-xl" />
      </Page>
    );
  }
  if (rows.ledger.length === 0 && rows.usage.length === 0) {
    return (
      <Page title={title} backTo="/guard">
        <div className="flex max-w-xl flex-col items-start gap-6">
          <HowFreeTimeWorks />
          {native ? (
            <Button asChild size="lg">
              <Link to="/guard/setup">{t('guard.setup.title')}</Link>
            </Button>
          ) : null}
        </div>
      </Page>
    );
  }

  const days = Array.from({ length: DAYS }, (_, i) => addDays(day.today, i - DAYS + 1));
  const stats = usageStats({
    days,
    ledger: rows.ledger,
    usage: rows.usage,
    apps: rows.apps,
    events: rows.events,
    range: {
      start: zonedDateTimeToInstant(days[0] ?? day.today, day.dayStart, day.timeZone),
      end: now,
    },
  });
  const {
    counted,
    granted,
    used,
    remaining,
    rows: allowance,
  } = quotaSummary(rows.ledger, rows.usage, day.today);
  const known = counted || used > 0;
  const apps = stats.byApp.filter((a) => a.minutes > 0).slice(0, TOP_APPS);
  const most = Math.max(1, ...apps.map((a) => a.minutes));

  return (
    <Page title={title} backTo="/guard">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-10">
          {known ? (
            <MainPanel
              id="leisure"
              label={t(remaining < 0 ? 'guard.stats.over' : 'guard.stats.left')}
              title={formatMinutes(Math.abs(remaining), t)}
              over={remaining < 0}
              note={t('guard.stats.used', {
                used: formatMinutes(used, t),
                granted: formatMinutes(granted, t),
              })}
            />
          ) : (
            <MainPanel
              id="leisure"
              title={t('guard.stats.uncounted')}
              note={t('guard.why.empty')}
            />
          )}
          <WeekStats stats={stats} today={day.today} />
        </div>
        <div className="flex min-w-0 flex-col gap-10">
          {allowance.length > 0 ? (
            <Section
              id="leisure-allowance"
              title={t('guard.why.title')}
              action={
                <span className="text-sm font-medium tabular-nums">
                  {formatMinutes(granted, t)}
                </span>
              }
            >
              <AllowanceRows rows={allowance} />
            </Section>
          ) : null}
          {apps.length > 0 ? (
            <Section id="leisure-apps" title={t('guard.stats.byApp')}>
              {stats.byCategory.length > 1 ? (
                <p className="mb-3 text-sm text-muted-foreground">
                  {stats.byCategory
                    .map((c) =>
                      t('guard.stats.category', {
                        name: t(`guard.category.${c.category}`, { defaultValue: c.category }),
                        time: formatMinutes(c.minutes, t),
                      }),
                    )
                    .join(', ')}
                  .
                </p>
              ) : null}
              <ul className="divide-y border-t text-sm">
                {apps.map((app) => (
                  <li key={app.appId} className="py-3">
                    <div className="flex flex-wrap justify-between gap-x-4">
                      <span className="min-w-0 flex-[1_1_7rem] font-medium wrap-break-word">
                        {app.name}
                      </span>
                      <span className="tabular-nums">{formatMinutes(app.minutes, t)}</span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-2 h-1.5 overflow-hidden rounded-xs bg-secondary"
                    >
                      <div
                        className="h-full min-w-0.5 rounded-xs bg-primary"
                        style={{ width: `${String((app.minutes / most) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>
      </div>
    </Page>
  );
}

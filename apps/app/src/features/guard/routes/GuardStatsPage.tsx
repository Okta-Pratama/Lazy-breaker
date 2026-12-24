import { formatMinutes } from '@/shared/format-minutes';
import { addDays, zonedDateTimeToInstant } from '@lazy-breaker/core';
import { Card, CardContent, CardHeader, CardTitle, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useNow } from '@/features/productivity';
import { Page } from '@/shared/Page';
import { HowFreeTimeWorks } from '../components/HowFreeTimeWorks';
import { RankCard, Tile } from '../components/StatsParts';
import { QuotaCard } from '../components/SummaryCards';
import { quotaSummary, usageStats } from '../lib/summary';
import { useGuardDay, useGuardRows } from '../lib/use-guard-data';

const DAYS = 7;

/** Statistik Lazy Guard 7 hari (04 §7): pemakaian per hari/kategori/aplikasi, blokir, darurat, uptime. */
export function Component() {
  const { t, i18n } = useTranslation();
  const now = useNow(60_000);
  const rows = useGuardRows();
  const day = useGuardDay(now);

  if (!rows || !day) {
    return (
      <Page title={t('guard.stats.title')} backTo="/guard">
        <Skeleton className="h-64 w-full" />
      </Page>
    );
  }

  const days = Array.from({ length: DAYS }, (_, i) => addDays(day.today, i - DAYS + 1));
  const range = {
    start: zonedDateTimeToInstant(days[0] as string, day.dayStart, day.timeZone),
    end: now,
  };
  const stats = usageStats({
    days,
    usage: rows.usage,
    apps: rows.apps,
    events: rows.events,
    range,
  });
  const quota = quotaSummary(rows.ledger, rows.usage, day.today);
  const maxDay = Math.max(1, ...stats.days.map((d) => d.minutes));
  const maxCategory = Math.max(1, ...stats.byCategory.map((c) => c.minutes));
  const maxApp = Math.max(1, ...stats.byApp.map((a) => a.minutes));
  const weekday = (d: string) =>
    new Date(`${d}T12:00:00Z`).toLocaleDateString(i18n.language, {
      weekday: 'short',
      timeZone: 'UTC',
    });

  return (
    <Page
      title={t('guard.stats.title')}
      description={t('guard.stats.description', { days: DAYS })}
      backTo="/guard"
    >
      <div className="flex flex-col gap-4">
        {quota.rows.length === 0 ? <HowFreeTimeWorks /> : <QuotaCard summary={quota} />}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile
            label={t('guard.stats.total')}
            value={formatMinutes(
              stats.days.reduce((s, d) => s + d.minutes, 0),
              t,
            )}
          />
          <Tile label={t('guard.stats.blocked')} value={String(stats.blocked)} />
          <Tile label={t('guard.stats.emergencies')} value={String(stats.emergencies)} />
          <Tile
            label={t('guard.stats.uptime')}
            value={
              stats.uptimePercent === null
                ? '–'
                : `${stats.uptimePercent.toLocaleString(i18n.language)}%`
            }
          />
        </dl>

        <Card>
          <CardHeader>
            <CardTitle>{t('guard.stats.perDay')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex h-40 items-end gap-2" aria-label={t('guard.stats.perDay')}>
              {stats.days.map((d) => (
                <li
                  key={d.day}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-xs text-muted-foreground tabular-nums">{d.minutes}</span>
                  <span
                    title={t('guard.stats.dayTooltip', { day: d.day, minutes: d.minutes })}
                    className="w-full max-w-10 rounded-t-xs bg-primary group-hover:opacity-80"
                    style={{
                      height: `${String(Math.max(d.minutes > 0 ? 4 : 0, (d.minutes / maxDay) * 100))}%`,
                    }}
                  />
                  <span className="text-xs text-muted-foreground">{weekday(d.day)}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <RankCard
            title={t('guard.stats.byCategory')}
            empty={t('guard.stats.empty')}
            items={stats.byCategory.map((c) => ({
              key: c.category,
              label: t(`guard.category.${c.category}`, { defaultValue: c.category }),
              value: c.minutes,
              detail: formatMinutes(c.minutes, t),
            }))}
            max={maxCategory}
          />
          <RankCard
            title={t('guard.stats.byApp')}
            empty={t('guard.stats.empty')}
            items={stats.byApp.slice(0, 8).map((a) => ({
              key: a.appId,
              label: a.name,
              value: a.minutes,
              detail: t('guard.stats.appDetail', {
                time: formatMinutes(a.minutes, t),
                count: a.blocked,
              }),
            }))}
            max={maxApp}
          />
        </div>
      </div>
    </Page>
  );
}

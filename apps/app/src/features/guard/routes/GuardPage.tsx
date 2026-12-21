import { lazyLockActive } from '@lazy-breaker/core';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@lazy-breaker/ui';
import { ChartColumn, Settings2, ShieldCheck, Smartphone, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { useNow } from '@/features/productivity';
import { computeAll, useScheduleContext, useScheduleRows } from '@/features/schedule';
import { Page, UnsupportedOnPlatform } from '@/shared/Page';
import { HowFreeTimeWorks } from '../components/HowFreeTimeWorks';
import { LazyLockCard, NextLockCard, QuotaCard } from '../components/SummaryCards';
import { useGuardSettings } from '../lib/settings';
import { quotaSummary } from '../lib/summary';
import { lazyLockClearedAt } from '../lib/sync';
import {
  lazyLockRequired,
  productiveMinutesToday,
  useDeviceId,
  useGuardDay,
  useGuardRows,
  useNativeGuard,
} from '../lib/use-guard-data';

/** Ringkasan Lazy Guard (04 §6): sisa Waktu Santai, alasannya, Lazy Lock, dan kunci berikutnya. */
export function Component() {
  const { t, i18n } = useTranslation();
  const platform = usePlatform();
  const native = platform.guard.isSupported();
  const now = useNow(60_000);
  const rows = useGuardRows();
  const day = useGuardDay(now);
  const guard = useGuardSettings();
  const scheduleRows = useScheduleRows();
  const scheduleCtx = useScheduleContext();
  const deviceId = useDeviceId();
  const { state } = useNativeGuard();

  const next = useMemo(() => {
    if (!scheduleRows || !scheduleCtx) return undefined;
    const range = { start: now, end: new Date(now.getTime() + 48 * 3_600_000) };
    return (
      computeAll(scheduleRows, scheduleCtx, range).find(
        (o) => o.guardMode !== 'none' && o.end.getTime() > now.getTime(),
      ) ?? null
    );
  }, [scheduleRows, scheduleCtx, now]);

  const actions = (
    <>
      <Button asChild variant="outline" size="sm">
        <Link to="/guard/stats">
          <ChartColumn aria-hidden="true" />
          {t('guard.stats.title')}
        </Link>
      </Button>
      <Button asChild variant="ghost" size="icon" aria-label={t('guard.settings.title')}>
        <Link to="/settings/guard">
          <Settings2 aria-hidden="true" />
        </Link>
      </Button>
    </>
  );

  if (!rows || !day || !guard || !scheduleCtx || next === undefined) {
    return (
      <Page title={t('guard.title')} actions={actions}>
        <div className="flex max-w-4xl flex-col gap-5" aria-busy="true">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Page>
    );
  }

  const summary = quotaSummary(rows.ledger, rows.usage, day.today);
  const progress = productiveMinutesToday(rows, day, now);
  const required = lazyLockRequired(guard, scheduleCtx.productivity.dailyTargetMinutes);
  const lockActive = lazyLockActive(now.toISOString(), {
    timezone: day.timeZone,
    dayStartTime: day.dayStart,
    lazyLock: {
      enabled: guard.lazyLock.enabled,
      checkTime: guard.lazyLock.checkTime,
      requiredMinutes: required,
      productiveMinutesSoFar: progress,
      clearedAt: lazyLockClearedAt(
        rows.sessions,
        rows.types,
        { timeZone: day.timeZone, dayStart: day.dayStart, lock: guard.lazyLock },
        day.today,
      ),
    },
  });
  const limitedHere = rows.apps.filter((a) => a.device_id === deviceId && a.is_limited).length;
  const needsSetup = native && state !== null && (!state.status.enabled || limitedHere === 0);
  const permissionsLost =
    native &&
    state !== null &&
    state.status.enabled &&
    (!state.permissions.usageAccess || !state.permissions.overlay);

  return (
    <Page title={t('guard.title')} description={t('guard.subtitle')} actions={actions}>
      <div className="flex max-w-4xl flex-col gap-5">
        {!platform.capabilities.appGuard ? (
          <Card>
            <CardContent className="pt-6">
              <UnsupportedOnPlatform feature={t('guard.title')} capability="appGuard" />
              <p className="mt-2 text-center text-sm text-muted-foreground">{t('guard.webNote')}</p>
            </CardContent>
          </Card>
        ) : null}
        {platform.capabilities.appGuard && !native ? (
          <Card>
            <CardHeader className="flex flex-row items-start gap-3">
              <Smartphone
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              />
              <div className="flex flex-col gap-1.5">
                <CardTitle>{t('guard.desktopTitle')}</CardTitle>
                <CardDescription>{t('guard.webNote')}</CardDescription>
              </div>
            </CardHeader>
          </Card>
        ) : null}
        {needsSetup ? (
          <Card>
            <CardHeader className="flex flex-row items-start gap-3">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
              <div className="flex flex-col gap-1.5">
                <CardTitle>{t('guard.emptyTitle')}</CardTitle>
                <CardDescription>{t('guard.emptyDescription')}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Button asChild>
                <Link to="/guard/setup">{t('guard.action')}</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}
        {permissionsLost ? (
          <Card className="border-destructive/50">
            <CardHeader className="flex flex-row items-start gap-3">
              <TriangleAlert
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-destructive"
              />
              <div className="flex flex-col gap-1.5">
                <CardTitle>{t('guard.permissionLost.title')}</CardTitle>
                <CardDescription>{t('guard.permissionLost.description')}</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline">
                <Link to="/guard/setup">{t('guard.permissionLost.action')}</Link>
              </Button>
            </CardContent>
          </Card>
        ) : null}
        {summary.rows.length === 0 ? <HowFreeTimeWorks /> : <QuotaCard summary={summary} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <LazyLockCard
            enabled={guard.lazyLock.enabled}
            checkTime={guard.lazyLock.checkTime}
            required={required}
            progress={progress}
            active={lockActive}
          />
          <NextLockCard next={next} locale={i18n.language} />
        </div>
        {native && !needsSetup ? (
          <Button asChild variant="outline" className="self-start">
            <Link to="/guard/apps">{t('guard.appsLink', { count: limitedHere })}</Link>
          </Button>
        ) : null}
      </div>
    </Page>
  );
}

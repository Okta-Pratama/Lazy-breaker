import { lazyLockActive, type GuardSettings } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS, Section, Skeleton } from '@lazy-breaker/ui';
import { ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { formatMinutes } from '@/shared/format-minutes';
import { quotaSummary } from '../lib/summary';
import { lazyLockClearedAt } from '../lib/sync';
import { useDeviceLock } from '../lib/use-device-lock';
import {
  lazyLockRequired,
  productiveMinutesToday,
  useDeviceId,
  type GuardDay,
  type GuardRows,
} from '../lib/use-guard-data';
import { LeisureGauge } from './LeisureGauge';
import { LockNotice } from './LockNotice';

/** Kunci aplikasi (04 §6): sisa Waktu Santai, aplikasi yang dibatasi, dan bila kuncinya mati. */
export function LockSection({
  rows,
  day,
  guard,
  dailyTargetMinutes,
  now,
}: {
  rows: GuardRows;
  day: GuardDay;
  guard: GuardSettings;
  dailyTargetMinutes: number;
  now: Date;
}) {
  const { t } = useTranslation();
  const native = usePlatform().guard.isSupported();
  const deviceId = useDeviceId();
  const { state, turnOn } = useDeviceLock();
  const summary = quotaSummary(rows.ledger, rows.usage, day.today);
  const known = summary.counted || summary.used > 0;
  const limited = rows.apps.filter((a) => a.is_limited);
  // Di HP hanya aplikasi HP itu; di web semua yang dibatasi, sekali per aplikasi.
  const count = native
    ? limited.filter((a) => a.device_id === deviceId).length
    : new Set(limited.map((a) => a.app_id)).size;
  const { lazyLock } = guard;
  const night =
    count > 0 &&
    state !== 'off' &&
    lazyLockActive(now.toISOString(), {
      timezone: day.timeZone,
      dayStartTime: day.dayStart,
      lazyLock: {
        enabled: lazyLock.enabled,
        checkTime: lazyLock.checkTime,
        requiredMinutes: lazyLockRequired(guard, dailyTargetMinutes),
        productiveMinutesSoFar: productiveMinutesToday(rows, day, now),
        clearedAt: lazyLockClearedAt(
          rows.sessions,
          rows.types,
          { timeZone: day.timeZone, dayStart: day.dayStart, lock: lazyLock },
          day.today,
        ),
      },
    });
  const arrow = <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />;

  return (
    <Section id="lock-title" title={t('guard.lock.title')}>
      {native && !deviceId ? (
        <Skeleton className="h-24 w-full" />
      ) : (
        <div className="flex flex-col gap-4">
          {count > 0 ? <LockNotice {...{ state, turnOn }} /> : null}
          {known ? (
            <LeisureGauge summary={summary} to="/guard/stats">
              {t('guard.today.used', {
                used: formatMinutes(summary.used, t),
                granted: formatMinutes(summary.granted, t),
              })}
            </LeisureGauge>
          ) : null}
          {night ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
              <p className="min-w-0 flex-[1_1_12rem]">
                {t('guard.lock.night', {
                  minutes: formatMinutes(lazyLock.unlockSessionMinutes, t),
                })}
              </p>
              <Button asChild variant="outline">
                <Link to={`/focus?start=${String(lazyLock.unlockSessionMinutes)}`}>
                  {t('guard.lock.focus')}
                </Link>
              </Button>
            </div>
          ) : null}
          {count > 0 ? (
            <ul className="divide-y border-t">
              {known ? null : (
                <ListRow
                  title={
                    <Link to="/guard/stats" className={ROW_LINK_CLASS}>
                      {t('guard.stats.title')}
                    </Link>
                  }
                  note={t('guard.lock.uncounted')}
                  control={arrow}
                />
              )}
              <ListRow
                title={
                  <Link to="/guard/apps" className={ROW_LINK_CLASS}>
                    {t('guard.appsTitle')}
                  </Link>
                }
                note={t('guard.lock.apps', { count })}
                control={arrow}
              />
            </ul>
          ) : (
            <div className="flex flex-col items-start gap-4 text-sm">
              <p className="max-w-[60ch] text-muted-foreground">
                {t('guard.lock.intro')} {native ? null : t('guard.lock.introOther')}
              </p>
              {native ? (
                <Button asChild variant="outline">
                  <Link to="/guard/setup">{t('guard.setup.title')}</Link>
                </Button>
              ) : null}
            </div>
          )}
        </div>
      )}
    </Section>
  );
}

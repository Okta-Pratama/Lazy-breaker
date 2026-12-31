import { lazyLockActive, type GuardSettings } from '@lazy-breaker/core';
import { Button, cn, Section, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { Bar } from '@/shared/Bar';
import { CARD_CLASS } from '@/shared/card';
import { formatMinutes } from '@/shared/format-minutes';
import { quotaSummary, limitedToday } from '../lib/summary';
import { lazyLockClearedAt } from '../lib/sync';
import { useDeviceLock } from '../lib/use-device-lock';
import {
  lazyLockRequired,
  productiveMinutesToday,
  useDeviceId,
  type GuardDay,
  type GuardRows,
} from '../lib/use-guard-data';
import { LockNotice } from './LockNotice';

const SHORT_LIST = 4;
const MORE_CLASS =
  'relative rounded-sm text-sm text-muted-foreground outline-none before:absolute before:-inset-x-3 before:-inset-y-3 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring';

/** Kunci aplikasi (04 §6): sisa Waktu Santai, lama tiap aplikasi dipakai, dan bila kuncinya mati. */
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
  const apps = limitedToday(
    native ? limited.filter((a) => a.device_id === deviceId) : limited,
    rows.usage,
    day.today,
  );
  const count = apps.length;
  // Menyembunyikan satu baris saja tidak menghemat tempat.
  const more = count > SHORT_LIST + 1 ? count - SHORT_LIST : 0;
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

  if (native && !deviceId) return <Skeleton className="h-48 w-full rounded-xl" />;
  if (count === 0 && !known) {
    return (
      <Section id="lock-title" title={t('guard.lock.title')} className={cn(CARD_CLASS, 'pb-5')}>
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
      </Section>
    );
  }
  const { granted, used, remaining } = summary;
  const over = remaining < 0;
  return (
    <Section
      id="lock-title"
      title={t('guard.today.title')}
      className={cn(CARD_CLASS, 'pb-4')}
      action={
        <Link to="/guard/stats" className={MORE_CLASS}>
          {t('guard.lock.details')}
        </Link>
      }
    >
      {count > 0 ? <LockNotice {...{ state, turnOn }} /> : null}
      {known ? (
        <>
          <p
            className={cn(
              'text-[1.75rem] leading-tight font-semibold tracking-tight tabular-nums',
              over && 'text-destructive',
            )}
          >
            {formatMinutes(Math.abs(remaining), t)}{' '}
            <span className="text-base font-medium tracking-normal">
              {t(over ? 'guard.lock.over' : 'guard.lock.left')}
            </span>
          </p>
          <Bar part={granted > 0 ? used / granted : 1} over={over} />
          <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm text-muted-foreground tabular-nums">
            <span>{t('guard.lock.used', { time: formatMinutes(used, t) })}</span>
            <span>{t('guard.lock.granted', { time: formatMinutes(granted, t) })}</span>
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t('guard.lock.uncounted')}</p>
      )}
      {night ? (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 text-sm">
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
      <div className="mt-4 border-t pt-4">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4 text-sm">
          <h3 className="font-semibold">{t('guard.appsTitle')}</h3>
          <Link to="/guard/apps" className={MORE_CLASS}>
            {t('guard.lock.manage')}
          </Link>
        </div>
        {count > 0 ? (
          <ul>
            {apps.slice(0, count - more).map((app) => (
              <li key={app.appId} className="flex items-center gap-3 py-2">
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-md bg-secondary text-sm font-semibold text-muted-foreground"
                >
                  {app.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1 wrap-break-word">{app.name}</span>
                <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                  {app.minutes > 0 ? formatMinutes(app.minutes, t) : t('guard.lock.unopened')}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t('guard.lock.noApps')}</p>
        )}
        {more > 0 ? (
          <p className="pt-1 text-sm text-muted-foreground">
            {t('guard.lock.moreApps', { count: more })}
          </p>
        ) : null}
      </div>
    </Section>
  );
}

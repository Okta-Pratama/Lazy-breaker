import { lazyLockActive, soundModeFor } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import {
  updateGuardSettings,
  useGuardSettings,
  type GuardSettingsPatch,
} from '@/app/data/guard-settings';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useNow } from '@/features/productivity';
import { computeAll, useScheduleContext, useScheduleRows } from '@/features/schedule';
import { AlarmSection, WakePermissionNotice } from '@/features/wakeup';
import { AppOnlyNotice } from '@/shared/AppOnlyNotice';
import { Page } from '@/shared/Page';
import { PermissionNotice } from '@/shared/PermissionNotice';
import { DuringSchedule } from '../components/DuringSchedule';
import { LeisureCard } from '../components/LeisureCard';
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
import { useSoundAccess } from '../lib/use-sound-access';

const NEXT_HOURS = 48;

/**
 * Penjaga (About #167): Waktu Santai, alarm, dan yang terjadi di HP saat ada jadwal, semuanya dalam
 * satu halaman tanpa tab. Yang jarang dipakai ada di balik tombol pengaturan.
 */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const native = platform.guard.isSupported();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const now = useNow(60_000);
  const rows = useGuardRows();
  const day = useGuardDay(now);
  const guard = useGuardSettings();
  const scheduleRows = useScheduleRows();
  const scheduleCtx = useScheduleContext();
  const deviceId = useDeviceId();
  const { state } = useNativeGuard();
  const access = useSoundAccess();
  const userId = session?.userId;

  const next = useMemo(() => {
    if (!scheduleRows || !scheduleCtx || !guard) return undefined;
    const range = { start: now, end: new Date(now.getTime() + NEXT_HOURS * 3_600_000) };
    const { autoSilence } = guard;
    return (
      computeAll(scheduleRows, scheduleCtx, range).find(
        (o) =>
          o.end > now &&
          (o.guardMode !== 'none' ||
            (autoSilence.enabled && soundModeFor(o, autoSilence) !== null)),
      ) ?? null
    );
  }, [scheduleRows, scheduleCtx, guard, now]);

  const save = useCallback(
    (patch: GuardSettingsPatch) => {
      if (repo && userId) void updateGuardSettings(db, repo, userId, patch);
    },
    [db, repo, userId],
  );

  const actions = (
    <Button asChild variant="ghost" size="icon">
      <Link to="/settings/guard" aria-label={t('guard.settings.open')}>
        <Settings2 aria-hidden="true" strokeWidth={1.75} />
      </Link>
    </Button>
  );

  if (!rows || !day || !guard || !scheduleRows || !scheduleCtx || next === undefined) {
    return (
      <Page title={t('guard.title')} actions={actions}>
        <div className="flex flex-col gap-6" aria-busy="true">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      </Page>
    );
  }

  const lockActive = lazyLockActive(now.toISOString(), {
    timezone: day.timeZone,
    dayStartTime: day.dayStart,
    lazyLock: {
      enabled: guard.lazyLock.enabled,
      checkTime: guard.lazyLock.checkTime,
      requiredMinutes: lazyLockRequired(guard, scheduleCtx.productivity.dailyTargetMinutes),
      productiveMinutesSoFar: productiveMinutesToday(rows, day, now),
      clearedAt: lazyLockClearedAt(
        rows.sessions,
        rows.types,
        { timeZone: day.timeZone, dayStart: day.dayStart, lock: guard.lazyLock },
        day.today,
      ),
    },
  });
  const limited = rows.apps.filter((a) => a.is_limited);
  // Di HP hanya aplikasi HP itu; di web semua yang dibatasi, sekali per aplikasi.
  const count = native
    ? limited.filter((a) => a.device_id === deviceId).length
    : new Set(limited.map((a) => a.app_id)).size;
  const needsSetup = native && state !== null && (!state.status.enabled || count === 0);
  const guardPermissionLost =
    state !== null &&
    state.status.enabled &&
    (!state.permissions.usageAccess || !state.permissions.overlay);

  return (
    <Page title={t('guard.title')} actions={actions}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-3 empty:hidden">
          {platform.wakeAlarm.isSupported() ? null : (
            <AppOnlyNotice
              title={t(platform.kind === 'web' ? 'guard.webTitle' : 'guard.desktopTitle')}
              description={t(platform.kind === 'web' ? 'guard.webNote' : 'guard.desktopNote')}
            />
          )}
          {guardPermissionLost ? (
            <PermissionNotice
              text={t('guard.permissionLost.description')}
              action={t('guard.permissionLost.action')}
              to="/guard/setup"
            />
          ) : null}
          <WakePermissionNotice />
          {guard.autoSilence.enabled && access === false ? (
            <PermissionNotice
              text={t('guard.silence.accessLost')}
              action={t('guard.silence.accessFix')}
              onClick={() => void platform.soundMode.openAccessSettings()}
            />
          ) : null}
        </div>
        <LeisureCard
          summary={quotaSummary(rows.ledger, rows.usage, day.today)}
          locked={lockActive}
        />
        <div className="grid items-start gap-x-14 gap-y-8 lg:grid-cols-2">
          <AlarmSection />
          <DuringSchedule
            guard={guard}
            apps={{ count, to: needsSetup ? '/guard/setup' : '/guard/apps' }}
            next={next}
            events={scheduleRows.events}
            timeZone={day.timeZone}
            access={access}
            onChange={save}
          />
        </div>
      </div>
    </Page>
  );
}

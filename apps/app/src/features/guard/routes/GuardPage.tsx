import type { AutoSilenceSettings } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useGuardSettings } from '@/app/data/guard-settings';
import { usePlatform } from '@/app/use-platform';
import { useNow } from '@/features/productivity';
import { useScheduleContext, useScheduleRows } from '@/features/schedule';
import { AlarmOverview } from '@/features/wakeup';
import { AppOnlyNotice } from '@/shared/AppOnlyNotice';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import type { BackState } from '@/shared/use-back-to';
import { LockSection } from '../components/LockSection';
import { SilenceSection } from '../components/SilenceSection';
import { useGuardDay, useGuardRows } from '../lib/use-guard-data';
import { useSaveGuard } from '../lib/use-save-guard';
import { useSoundAccess } from '../lib/use-sound-access';

const BACK: BackState = { back: '/guard' };

/** Alarm & Kunci (About #167, #218): alarm berikutnya, lalu kunci aplikasi dan HP senyap. */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const now = useNow(60_000);
  const rows = useGuardRows();
  const day = useGuardDay(now);
  const guard = useGuardSettings();
  const schedule = useScheduleRows();
  const ctx = useScheduleContext();
  const access = useSoundAccess();
  const save = useSaveGuard();
  const where = platform.kind === 'web' ? 'web' : 'desktop';
  const saveSilence = useCallback(
    (autoSilence: Partial<AutoSilenceSettings>) => void save({ autoSilence }),
    [save],
  );

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        compact
        title={t('guard.title')}
        actions={
          <Button asChild variant="ghost" size="icon" className="-mr-3">
            <Link
              to="/settings/guard"
              state={BACK}
              aria-label={t('settings.open', { name: t('settings.sections.guard') })}
            >
              <Settings2 aria-hidden="true" strokeWidth={1.75} />
            </Link>
          </Button>
        }
      />
      {platform.wakeAlarm.isSupported() ? null : (
        <AppOnlyNotice
          title={t(`guard.${where}Title`)}
          {...(where === 'desktop' ? { description: t('guard.desktopNote') } : {})}
        />
      )}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-9 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-x-14">
        <div className="flex min-w-0 flex-col gap-9">
          <AlarmOverview />
        </div>
        <div className="flex min-w-0 flex-col gap-9">
          {rows && day && guard && schedule && ctx ? (
            <>
              <LockSection
                {...{ rows, day, guard, now }}
                dailyTargetMinutes={ctx.productivity.dailyTargetMinutes}
              />
              <SilenceSection
                settings={guard.autoSilence}
                events={schedule.events}
                meetings={schedule.meetings}
                prayers={
                  ctx.settings.prayer.enabled && ctx.location
                    ? ctx.settings.prayer.enabledPrayers.length
                    : 0
                }
                now={now}
                access={access}
                onChange={saveSilence}
              />
            </>
          ) : (
            <Skeleton className="h-40 w-full" />
          )}
        </div>
      </div>
    </div>
  );
}

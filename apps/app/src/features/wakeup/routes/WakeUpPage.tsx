import type { WakePermissions } from '@lazy-breaker/platform';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { AlarmClock, Info, Plus, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useNow, useScheduleRows } from '@/features/schedule';
import { Page } from '@/shared/Page';
import { AlarmCard } from '../components/AlarmCard';
import { PermissionBanner, SickModeCard, WakeStatsCard } from '../components/WakePanels';
import { needsCamera } from '../lib/alarm-draft';
import {
  updateWakeSettings,
  useNextRings,
  useWakeAlarms,
  useWakeLogs,
  useWakeSettings,
} from '../lib/hooks';
import { notifyWakeChanged } from '../lib/use-wake-sync';
import { useStringList } from '@/shared/use-string-list';

/** Daftar alarm (08 §2). Di Web/Windows tetap bisa diedit, berbunyi di HP Android (08 §9). */
export function Component() {
  const { t } = useTranslation();
  const emptyHighlights = useStringList('wakeup.emptyHighlights');
  const platform = usePlatform();
  const { db, session } = useData();
  const native = platform.wakeAlarm.isSupported();
  const alarms = useWakeAlarms();
  const logs = useWakeLogs();
  const settings = useWakeSettings();
  const scheduleRows = useScheduleRows();
  const now = useNow();
  const rings = useNextRings(alarms, now);
  const repo = useRepository('wake_alarms');
  const settingsRepo = useRepository('user_settings');
  const [permissions, setPermissions] = useState<WakePermissions | null>(null);
  const [testState, setTestState] = useState<'idle' | 'done' | 'failed'>('idle');

  useEffect(() => {
    if (!native) return;
    let alive = true;
    const refresh = () => {
      void platform.wakeAlarm
        .getPermissionStatus()
        .then((p) => alive && setPermissions(p))
        .catch(() => undefined);
    };
    refresh();
    // Kembali dari layar pengaturan sistem → baca ulang izin.
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [native, platform]);

  const add = (
    <Button asChild size="sm">
      <Link to="/wakeup/new">
        <Plus aria-hidden="true" className="size-4" />
        {t('wakeup.add')}
      </Link>
    </Button>
  );

  if (!alarms || !logs || !settings || !scheduleRows || !rings) {
    return (
      <Page title={t('wakeup.title')} description={t('wakeup.description')}>
        <Skeleton className="h-48 w-full max-w-3xl" />
      </Page>
    );
  }

  const titles = new Map(scheduleRows.events.map((e) => [e.id, e.title]));
  const cameraNeeded = alarms.some((a) => a.is_enabled && needsCamera(a.challenges));
  const prayerWithoutLocation =
    !rings.hasLocation && alarms.some((a) => a.is_enabled && a.time_mode === 'linked_prayer');

  const toggle = async (id: string, enabled: boolean) => {
    if (!repo) return;
    await repo.update(id, { is_enabled: enabled });
    notifyWakeChanged();
  };

  const testRing = async () => {
    try {
      await platform.wakeAlarm.testRing({ seconds: 5 });
      setTestState('done');
    } catch {
      setTestState('failed');
    }
  };

  return (
    <Page
      title={t('wakeup.title')}
      description={t('wakeup.description')}
      actions={alarms.length > 0 ? add : null}
    >
      <div className="flex max-w-3xl flex-col gap-4">
        {native ? (
          permissions ? (
            <PermissionBanner permissions={permissions} cameraNeeded={cameraNeeded} />
          ) : null
        ) : (
          <p className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-sm">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {t('wakeup.androidOnlyNote')}
          </p>
        )}
        {prayerWithoutLocation ? (
          <p className="rounded-lg bg-secondary p-3 text-sm">{t('wakeup.needsLocation')}</p>
        ) : null}

        {alarms.length === 0 ? (
          <EmptyState
            icon={AlarmClock}
            title={t('wakeup.emptyTitle')}
            description={t('wakeup.emptyDescription')}
            highlights={emptyHighlights}
          >
            {add}
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-2">
            {alarms.map((alarm) => (
              <li key={alarm.id}>
                <AlarmCard
                  alarm={alarm}
                  eventTitle={
                    alarm.linked_event_id ? (titles.get(alarm.linked_event_id) ?? null) : null
                  }
                  next={rings.next.get(alarm.id)}
                  timeZone={rings.timeZone}
                  now={now}
                  onToggle={(enabled) => void toggle(alarm.id, enabled)}
                />
              </li>
            ))}
          </ul>
        )}

        {native ? (
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => void testRing()}>
              <Volume2 aria-hidden="true" className="size-4" />
              {t('wakeup.testRing')}
            </Button>
            {testState !== 'idle' ? (
              <p role="status" className="text-sm text-muted-foreground">
                {t(testState === 'done' ? 'wakeup.testRingDone' : 'wakeup.testRingFailed')}
              </p>
            ) : null}
          </div>
        ) : null}

        {session ? (
          <SickModeCard
            settings={settings}
            now={now}
            timeZone={rings.timeZone}
            onChange={(until) => {
              if (!settingsRepo) return;
              void updateWakeSettings(db, settingsRepo, session.userId, {
                sickModeUntil: until,
              }).then(notifyWakeChanged);
            }}
          />
        ) : null}
        <WakeStatsCard logs={logs} now={now} />
      </div>
    </Page>
  );
}

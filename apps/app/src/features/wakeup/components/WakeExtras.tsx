import { Button, Card, CardContent } from '@lazy-breaker/ui';
import { Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useNow, useScheduleContext } from '@/features/schedule';
import { updateWakeSettings, useWakeLogs, useWakeSettings } from '../lib/hooks';
import { notifyWakeChanged } from '../lib/events';
import { SickModeCard, WakeStatsCard } from './WakePanels';

/** Bagian alarm yang jarang dipakai (uji bunyi, Mode Sakit, riwayat), di pengaturan Alarm & Kunci. */
export function WakeExtras() {
  const { t } = useTranslation();
  const { wakeAlarm } = usePlatform();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const settings = useWakeSettings();
  const logs = useWakeLogs();
  const ctx = useScheduleContext();
  const now = useNow();
  const [test, setTest] = useState<'idle' | 'done' | 'failed'>('idle');
  if (!settings || !logs || !ctx || !session) return null;
  return (
    <>
      {wakeAlarm.isSupported() ? (
        <Card>
          <CardContent className="flex flex-wrap items-center gap-3 p-4">
            <Button
              variant="outline"
              onClick={() =>
                void wakeAlarm.testRing({ seconds: 5 }).then(
                  () => setTest('done'),
                  () => setTest('failed'),
                )
              }
            >
              <Volume2 aria-hidden="true" />
              {t('wakeup.testRing')}
            </Button>
            {test === 'idle' ? null : (
              <p role="status" className="text-sm text-muted-foreground">
                {t(test === 'done' ? 'wakeup.testRingDone' : 'wakeup.testRingFailed')}
              </p>
            )}
          </CardContent>
        </Card>
      ) : null}
      <SickModeCard
        settings={settings}
        now={now}
        timeZone={ctx.timeZone}
        onChange={(until) => {
          if (!repo) return;
          void updateWakeSettings(db, repo, session.userId, { sickModeUntil: until }).then(
            notifyWakeChanged,
          );
        }}
      />
      <WakeStatsCard logs={logs} now={now} />
    </>
  );
}

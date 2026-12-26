import { Button, ListRow, Section, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useNow, useScheduleContext } from '@/features/schedule';
import { useUndoStore } from '@/shared/undo-store';
import { notifyWakeChanged } from '../lib/events';
import { formatRing } from '../lib/format';
import { updateWakeSettings, useWakeSettings } from '../lib/hooks';

const DAY = 24 * 60 * 60_000;

/** Bagian alarm di pengaturan Alarm & Kunci: Mode Sakit (08 §6) dan uji bunyi. */
export function AlarmSettings() {
  const { t, i18n } = useTranslation();
  const { wakeAlarm } = usePlatform();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const settings = useWakeSettings();
  const ctx = useScheduleContext();
  const now = useNow();
  const show = useUndoStore((s) => s.show);
  if (!settings || !ctx || !session || !repo) return null;
  const until = settings.sickModeUntil ? new Date(settings.sickModeUntil) : null;
  const sick = until !== null && until > now;
  return (
    <Section id="alarm-settings" title={t('wakeup.title')}>
      <ul className="divide-y border-t">
        <ListRow
          title={t('wakeup.sick.title')}
          note={
            sick
              ? t('wakeup.sick.until', {
                  time: formatRing(until, {
                    now,
                    timeZone: ctx.timeZone,
                    locale: i18n.language,
                    t,
                  }),
                })
              : t('wakeup.sick.description')
          }
          control={
            <Switch
              checked={sick}
              aria-label={t('wakeup.sick.title')}
              onCheckedChange={(on) => {
                const sickModeUntil = on ? new Date(Date.now() + DAY).toISOString() : null;
                void updateWakeSettings(db, repo, session.userId, { sickModeUntil }).then(
                  notifyWakeChanged,
                );
              }}
            />
          }
        />
        {wakeAlarm.isSupported() ? (
          <ListRow
            title={t('wakeup.testRing')}
            note={t('wakeup.testRingHint')}
            control={
              <Button
                variant="outline"
                onClick={() =>
                  void wakeAlarm.testRing({ seconds: 5 }).then(
                    () => show({ message: t('wakeup.testRingDone') }),
                    () => show({ message: t('wakeup.testRingFailed') }),
                  )
                }
              >
                {t('wakeup.testRingAction')}
              </Button>
            }
          />
        ) : null}
      </ul>
    </Section>
  );
}

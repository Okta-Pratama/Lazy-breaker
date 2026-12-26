import { activeMute } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Note, useNow, useScheduleContext } from '@/features/schedule';
import { formatRing } from '../lib/format';
import { useSetMute, useWakeSettings } from '../lib/hooks';

/** Pengingat di Hari Ini selama alarm dibungkam, supaya tidak ada yang mengandalkan alarm yang diam. */
export function TodayMuted() {
  const { t, i18n } = useTranslation();
  const settings = useWakeSettings();
  const ctx = useScheduleContext();
  const now = useNow();
  const setMute = useSetMute();
  const mute = settings ? activeMute(settings.alarmMute, now) : null;
  if (!mute || !ctx) return null;
  const text = mute.until
    ? t('wakeup.mute.today', {
        time: formatRing(new Date(mute.until), {
          now,
          timeZone: ctx.timeZone,
          locale: i18n.language,
          t,
        }),
      })
    : t('wakeup.mute.todayManual');
  return (
    <Note role="status" text={text}>
      <Button variant="outline" onClick={() => void setMute(null)}>
        {t('wakeup.mute.undo')}
      </Button>
    </Note>
  );
}

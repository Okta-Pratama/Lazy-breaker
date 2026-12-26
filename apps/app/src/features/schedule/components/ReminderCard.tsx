import { Button } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { browserStorage } from '@/shared/browser-storage';
import { useReminderStatus } from '../lib/use-reminders';
import { Note } from './Note';

const WEB_DISMISS_KEY = 'lb-reminder-web-banner-dismissed';

/**
 * Di Hari Ini: hanya tampil bila pengingatnya belum bisa berbunyi dan ada yang bisa dilakukan.
 * Penjelasannya selalu ada sebelum izin diminta (CLAUDE.md §9). Yang sudah menolak tidak ditanya
 * lagi; caranya menyalakan ada di Pengaturan › Pengingat.
 */
export function ReminderCard() {
  const { t } = useTranslation();
  const { status, request, openExactAlarmSettings, kind } = useReminderStatus();
  const [dismissed, setDismissed] = useState(
    () => browserStorage()?.getItem(WEB_DISMISS_KEY) === '1',
  );
  const [busy, setBusy] = useState(false);

  const button = (label: string, action: () => Promise<void>) => (
    <Button
      variant="outline"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        action()
          .catch((error: unknown) => console.warn('Izin pengingat gagal diproses', error))
          .finally(() => setBusy(false));
      }}
    >
      {label}
    </Button>
  );

  if (status.state === 'prompt') {
    return (
      <Note role="status" text={t('schedule.reminders.card.explain')}>
        {button(t('schedule.reminders.card.allow'), request)}
      </Note>
    );
  }
  if (status.state !== 'granted') return null;
  if (status.exactAlarm !== 'granted') {
    return (
      <Note role="status" text={t('schedule.reminders.card.exactAlarm')}>
        {button(t('schedule.reminders.card.openSettings'), openExactAlarmSettings)}
      </Note>
    );
  }
  if (kind !== 'web' || dismissed) return null;
  return (
    <Note role="status" text={t('schedule.reminders.card.webOnly')}>
      <Button
        variant="outline"
        onClick={() => {
          browserStorage()?.setItem(WEB_DISMISS_KEY, '1');
          setDismissed(true);
        }}
      >
        {t('schedule.reminders.card.dismiss')}
      </Button>
    </Note>
  );
}

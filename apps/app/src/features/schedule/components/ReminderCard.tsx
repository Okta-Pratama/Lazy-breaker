import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { BellRing } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useReminderStatus } from '../lib/use-reminders';

const WEB_DISMISS_KEY = 'lb-reminder-web-banner-dismissed';

function readDismissed(): boolean {
  try {
    return localStorage.getItem(WEB_DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Layar penjelasan sebelum meminta izin notifikasi (CLAUDE.md §9), status alarm tepat waktu
 * Android, dan banner web "pasang aplikasi". `compact` = di Hari Ini: hanya tampil jika perlu aksi.
 */
export function ReminderCard({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { status, request, openExactAlarmSettings, kind } = useReminderStatus();
  const [dismissed, setDismissed] = useState(readDismissed);
  const [busy, setBusy] = useState(false);

  if (status.state === 'loading') return null;

  const run = (action: () => Promise<void>) => {
    setBusy(true);
    action()
      .catch((error: unknown) => console.warn('Izin pengingat gagal diproses', error))
      .finally(() => setBusy(false));
  };

  let message: string;
  let action: { label: string; onClick: () => void } | null = null;
  if (status.state === 'prompt') {
    message = t('schedule.reminders.card.explain');
    action = { label: t('schedule.reminders.card.allow'), onClick: () => run(request) };
  } else if (status.state === 'denied') {
    if (compact) return null;
    message = t('schedule.reminders.card.denied');
  } else if (status.exactAlarm !== 'granted') {
    message = t('schedule.reminders.card.exactAlarm');
    action = {
      label: t('schedule.reminders.card.openSettings'),
      onClick: () => run(openExactAlarmSettings),
    };
  } else if (kind === 'web') {
    if (compact && dismissed) return null;
    message = t('schedule.reminders.card.webOnly');
  } else {
    if (compact) return null;
    message = t(
      kind === 'desktop'
        ? 'schedule.reminders.card.activeDesktop'
        : 'schedule.reminders.card.active',
    );
  }

  const dismissWeb = () => {
    try {
      localStorage.setItem(WEB_DISMISS_KEY, '1');
    } catch {
      // Tidak masalah jika tidak tersimpan; banner hanya muncul lagi.
    }
    setDismissed(true);
  };

  return (
    <Card role={compact ? 'status' : undefined}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BellRing aria-hidden="true" className="size-5" strokeWidth={1.75} />
          {t('schedule.reminders.card.title')}
        </CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      {action || (compact && kind === 'web' && status.state === 'granted') ? (
        <CardContent className="flex flex-wrap gap-2">
          {action ? (
            <Button size="sm" disabled={busy} onClick={action.onClick}>
              {action.label}
            </Button>
          ) : null}
          {compact && kind === 'web' && status.state === 'granted' ? (
            <Button size="sm" variant="ghost" onClick={dismissWeb}>
              {t('schedule.reminders.card.dismiss')}
            </Button>
          ) : null}
        </CardContent>
      ) : null}
    </Card>
  );
}

import { EmptyState, Skeleton } from '@lazy-breaker/ui';
import { AlarmClock } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { useNow, useScheduleRows } from '@/features/schedule';
import { Page } from '@/shared/Page';
import { useBackState } from '@/shared/use-back-to';
import { AlarmEditor } from '../components/AlarmEditor';
import { defaultDraft, draftFromLink, draftFromRow } from '../lib/alarm-draft';
import { useAlarms, useWakeAlarms, useWakeSettings } from '../lib/hooks';

/** Buat (`/wakeup/new`) atau ubah (`/wakeup/:id`) alarm. */
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const [params] = useSearchParams();
  const origin = useBackState();
  // Bisa dibuka dari halaman sebuah jadwal; pulangnya ke sana lagi.
  const home = origin?.back ?? '/guard';
  const { wakeAlarm } = usePlatform();
  const now = useNow();
  const rows = useWakeAlarms();
  const alarms = useAlarms(now);
  const settings = useWakeSettings();
  const events = useScheduleRows()?.events;
  const existing = id ? rows?.find((a) => a.id === id) : undefined;
  const missing = id !== undefined && rows !== undefined && !existing;

  const linkable = useMemo(
    () =>
      events
        ?.filter((e) => !e.all_day && e.is_active)
        .sort((a, b) => a.title.localeCompare(b.title)),
    [events],
  );

  return (
    <Page
      title={t(id ? 'wakeup.form.editTitle' : 'wakeup.form.newTitle')}
      ownHead={!missing}
      backTo={home}
      backState={origin?.origin}
    >
      {missing ? (
        <EmptyState
          icon={AlarmClock}
          title={t('wakeup.form.notFound')}
          description={t('wakeup.form.notFoundHint')}
          action={{ label: t('wakeup.form.toList'), onClick: () => void navigate('/guard') }}
        />
      ) : alarms && settings && linkable && (!id || existing) ? (
        <AlarmEditor
          key={id ?? 'new'}
          initial={
            existing
              ? draftFromRow(existing, settings)
              : draftFromLink(params, defaultDraft(settings), linkable)
          }
          {...{ existing, alarms, settings, now }}
          title={t(id ? 'wakeup.form.editTitle' : 'wakeup.form.newTitle')}
          hint={wakeAlarm.isSupported() ? null : t('wakeup.form.onPhone')}
          events={linkable}
          home={home}
          homeState={origin?.origin}
        />
      ) : (
        <Skeleton className="h-96 w-full max-w-2xl" />
      )}
    </Page>
  );
}

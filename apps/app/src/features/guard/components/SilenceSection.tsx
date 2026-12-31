import type { AutoSilenceSettings, MeetingEntry, RowOf } from '@lazy-breaker/core';
import { Button, cn, ROW_LINK_CLASS, Switch } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { usePlatform } from '@/app/use-platform';
import { CARD_CLASS } from '@/shared/card';
import { PermissionNotice } from '@/shared/PermissionNotice';
import type { BackState } from '@/shared/use-back-to';
import { silenceChoices, silenceSummary, upcomingEvents, upcomingMeetings } from '../lib/silence';
import { SilenceSheet, type SilenceView } from './SilenceSheet';

const BACK: BackState = { back: '/guard' };

/** HP senyap selama jadwal berjalan. Yang bisa dipilih hanya yang memang ada di jadwal (About #172). */
export function SilenceSection({
  settings,
  events,
  meetings,
  prayers,
  now,
  access,
  onChange,
}: {
  settings: AutoSilenceSettings;
  events: readonly RowOf<'events'>[];
  meetings: readonly MeetingEntry[];
  /** Banyaknya waktu sholat yang ditampilkan di jadwal. */
  prayers: number;
  now: Date;
  /** Izin Jangan Ganggu; `null` = perangkat ini tidak memerlukannya. */
  access: boolean | null;
  onChange: (patch: Partial<AutoSilenceSettings>) => void;
}) {
  const { t, i18n } = useTranslation();
  const { soundMode } = usePlatform();
  const [view, setView] = useState<SilenceView | null>(null);
  const upcoming = useMemo(() => upcomingEvents(events, now), [events, now]);
  const choices = useMemo(
    () => silenceChoices(upcoming, prayers, upcomingMeetings(meetings, now).length),
    [upcoming, prayers, meetings, now],
  );
  const nothing = upcoming.length === 0 && choices.length === 0;

  const toggle = (enabled: boolean) => {
    // Izin dulu, baru menyala: sakelar yang menyala tanpa izin hanya janji kosong.
    if (enabled && access === false) setView('access');
    else onChange({ enabled });
  };

  return (
    <section aria-labelledby="silence-title" className={cn(CARD_CLASS, 'relative pb-4')}>
      {settings.enabled && access === false ? (
        <div className="relative z-10 mb-4">
          <PermissionNotice
            text={t('guard.silence.accessLost')}
            action={t('guard.silence.accessFix')}
            onClick={() => void soundMode.openAccessSettings()}
          />
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-[1_1_10rem]">
          <h2 id="silence-title" className="leading-snug font-semibold tracking-tight">
            {nothing ? (
              t('guard.silence.title')
            ) : (
              <button
                type="button"
                onClick={() => setView('main')}
                className={cn('text-left', ROW_LINK_CLASS, 'after:rounded-xl')}
              >
                {t('guard.silence.title')}
              </button>
            )}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {nothing
              ? t('guard.silence.noSchedule')
              : settings.enabled
                ? silenceSummary(settings, upcoming, choices, i18n.language, t)
                : t('guard.silence.off')}
          </p>
        </div>
        {nothing ? (
          <Button asChild variant="outline">
            <Link to="/schedule/new" state={BACK}>
              {t('guard.silence.addSchedule')}
            </Link>
          </Button>
        ) : (
          <Switch
            className="z-10"
            checked={settings.enabled}
            aria-label={t('guard.silence.toggle')}
            onCheckedChange={toggle}
          />
        )}
      </div>
      <SilenceSheet
        view={view}
        onView={setView}
        settings={settings}
        events={events}
        upcoming={upcoming}
        choices={choices}
        access={access}
        onChange={onChange}
      />
    </section>
  );
}

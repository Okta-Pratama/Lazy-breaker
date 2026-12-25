import type { AutoSilenceSettings, MeetingEntry, RowOf } from '@lazy-breaker/core';
import { Button, Card, cn, ROW_LINK_CLASS, Section, Switch } from '@lazy-breaker/ui';
import { VolumeX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { silenceChoices, silenceSummary, upcomingEvents, upcomingMeetings } from '../lib/silence';
import { SettingRow } from './SettingRow';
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
    <Section id="silence-title" title={t('guard.silence.section')}>
      <Card>
        <ul>
          {nothing ? (
            <SettingRow
              icon={VolumeX}
              title={t('guard.silence.title')}
              note={t('guard.silence.noSchedule')}
            >
              <Button asChild variant="outline">
                <Link to="/schedule/new" state={BACK}>
                  {t('guard.silence.addSchedule')}
                </Link>
              </Button>
            </SettingRow>
          ) : (
            <SettingRow
              icon={VolumeX}
              title={
                <button
                  type="button"
                  onClick={() => setView('main')}
                  className={cn('text-left', ROW_LINK_CLASS)}
                >
                  {t('guard.silence.title')}
                </button>
              }
              note={
                settings.enabled
                  ? silenceSummary(settings, upcoming, choices, i18n.language, t)
                  : t('guard.silence.off')
              }
            >
              <Switch
                className="relative"
                checked={settings.enabled}
                aria-label={t('guard.silence.toggle')}
                onCheckedChange={toggle}
              />
            </SettingRow>
          )}
        </ul>
      </Card>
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
    </Section>
  );
}

import { soundModeFor, type GuardSettings, type Occurrence, type RowOf } from '@lazy-breaker/core';
import { Card, cn, ROW_LINK_CLASS, Section, Switch } from '@lazy-breaker/ui';
import { CalendarDays, ChevronRight, Lock, Vibrate, VolumeX, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatClock } from '@/features/schedule';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { silenceSummary } from '../lib/silence';
import { SilenceSheet, type SilenceView } from './SilenceSheet';

function Row({
  icon: Icon,
  title,
  note,
  children,
}: {
  icon: LucideIcon;
  title: ReactNode;
  note: string;
  children?: ReactNode;
}) {
  return (
    <li className="relative flex min-h-16 items-center gap-4 px-5 py-3">
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </span>
      {children}
    </li>
  );
}

/** "Saat ada jadwal": kunci aplikasi, senyap otomatis, dan jadwal berikutnya yang terkena. */
export function DuringSchedule({
  guard,
  apps,
  next,
  events,
  timeZone,
  access,
  onChange,
}: {
  guard: GuardSettings;
  apps: { count: number; to: string };
  next: Occurrence | null;
  events: readonly RowOf<'events'>[];
  timeZone: string;
  /** Izin Jangan Ganggu; `null` = perangkat ini tidak memerlukannya. */
  access: boolean | null;
  onChange: (patch: GuardSettingsPatch) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const [view, setView] = useState<SilenceView | null>(null);
  const { autoSilence } = guard;
  const sound = next && autoSilence.enabled ? soundModeFor(next, autoSilence) : null;
  const SoundIcon = sound === 'vibrate' ? Vibrate : VolumeX;

  const toggle = (enabled: boolean) => {
    // Izin dulu, baru menyala: sakelar yang menyala tanpa izin hanya janji kosong.
    if (enabled && access === false) setView('access');
    else onChange({ autoSilence: { enabled } });
  };

  return (
    <Section id="during-title" title={t('guard.during.title')} headerClassName="lg:min-h-11">
      <Card>
        <ul className="divide-y">
          <Row
            icon={Lock}
            title={
              <Link to={apps.to} className={ROW_LINK_CLASS}>
                {t('guard.during.apps')}
              </Link>
            }
            note={
              apps.count > 0
                ? t('guard.during.appsCount', { count: apps.count })
                : t('guard.during.appsNone')
            }
          >
            <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
          </Row>
          <Row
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
              autoSilence.enabled
                ? silenceSummary(autoSilence, events, locale, t)
                : t('guard.silence.off')
            }
          >
            <Switch
              className="relative"
              checked={autoSilence.enabled}
              aria-label={t('guard.silence.toggle')}
              onCheckedChange={toggle}
            />
          </Row>
          {next ? (
            <Row
              icon={CalendarDays}
              title={t('guard.during.next')}
              note={`${next.title}, ${new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone }).format(next.start)} ${formatClock(next.start, timeZone, locale)}–${formatClock(next.end, timeZone, locale)}`}
            >
              <span className="flex shrink-0 gap-2 text-muted-foreground">
                {next.guardMode === 'none' ? null : (
                  <Lock
                    role="img"
                    aria-label={t('guard.during.locks')}
                    className="size-4"
                    strokeWidth={1.75}
                  />
                )}
                {sound ? (
                  <SoundIcon
                    role="img"
                    aria-label={t(`guard.during.${sound}`)}
                    className="size-4"
                    strokeWidth={1.75}
                  />
                ) : null}
              </span>
            </Row>
          ) : (
            <Row
              icon={CalendarDays}
              title={t('guard.during.next')}
              note={t('guard.during.nextNone')}
            />
          )}
        </ul>
      </Card>
      <SilenceSheet
        view={view}
        onView={setView}
        settings={autoSilence}
        events={events}
        access={access}
        onChange={(patch) => onChange({ autoSilence: patch })}
      />
    </Section>
  );
}

import type {
  Conflict,
  ConflictSeverity,
  Occurrence,
  PrayerConflict,
  Range,
} from '@lazy-breaker/core';
import { groupPrayerConflicts, suggestSlot } from '@lazy-breaker/core';
import { Badge, cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatClock, formatDay } from '../lib/time';

const SEVERITY_STYLE: Record<ConflictSeverity, string> = {
  hard: 'border-destructive/60 bg-destructive/5',
  warning: 'border-warning/60 bg-warning/5',
  info: 'border-border',
  sleep: 'border-sleep/60 bg-sleep/5',
};

/** Ringkas daftar tanggal: tiga pertama + "dan N lainnya". */
function datesText(dates: readonly string[], locale: string, more: (n: number) => string): string {
  const shown = dates.slice(0, 3).map((d) => formatDay(d, locale, 'short'));
  return dates.length > 3 ? `${shown.join(', ')} ${more(dates.length - 3)}` : shown.join(', ');
}

/**
 * Daftar bentrok per pasangan event (03 §5 langkah 4) + sholat tanpa celah + saran slot untuk
 * kejadian pertama (`busy` & `dayOf` dipakai untuk mencari slot kosong di hari yang sama).
 */
export function ConflictList({
  conflicts,
  prayers,
  busy,
  dayOf,
  timeZone,
}: {
  conflicts: readonly Conflict[];
  prayers: readonly PrayerConflict[];
  busy?: readonly Occurrence[];
  dayOf?: (occurrence: Occurrence) => Range;
  timeZone: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const more = (count: number) => t('schedule.conflicts.more', { count });

  return (
    <ul className="flex flex-col gap-2">
      {conflicts.map((c) => {
        const first = c.overlaps[0];
        // Saran digeser untuk pihak yang prioritasnya lebih rendah (yang lebih mudah dipindah).
        const movable = first ? (first.a.priority <= first.b.priority ? first.a : first.b) : null;
        const slot = movable && busy && dayOf ? suggestSlot(movable, busy, dayOf(movable)) : null;
        const dates = datesText(c.dates, locale, more);
        return (
          <li
            key={c.pairKey}
            className={cn('rounded-lg border bg-card p-4 text-sm', SEVERITY_STYLE[c.severity])}
          >
            <Badge
              variant="secondary"
              className={c.severity === 'hard' ? 'text-destructive' : undefined}
            >
              {t(`schedule.conflicts.severity.${c.severity}`)}
            </Badge>
            <p className="mt-2">
              {c.severity === 'sleep'
                ? t('schedule.conflicts.sleepPair', {
                    a: c.a.kind === 'sleep' ? c.b.title : c.a.title,
                    minutes: c.overlapMinutes,
                    count: c.dates.length,
                    dates,
                  })
                : t('schedule.conflicts.pair', {
                    a: c.a.title,
                    b: c.b.title,
                    count: c.dates.length,
                    dates,
                  })}
            </p>
            {slot && movable ? (
              <p className="mt-1 text-muted-foreground">
                {t('schedule.conflicts.suggest', {
                  title: movable.title,
                  start: formatClock(slot.start, timeZone, locale),
                  end: formatClock(slot.end, timeZone, locale),
                })}
              </p>
            ) : null}
          </li>
        );
      })}
      {groupPrayerConflicts(prayers).map((p) => (
        <li
          key={p.key}
          className={cn(
            'rounded-lg border bg-card p-4 text-sm',
            SEVERITY_STYLE[p.sleepOnly ? 'info' : 'warning'],
          )}
        >
          <Badge variant="secondary">{t('schedule.conflicts.severity.prayer')}</Badge>
          <p className="mt-2">
            {t(p.sleepOnly ? 'schedule.conflicts.prayerSleep' : 'schedule.conflicts.prayerNoGap', {
              prayer: t(`schedule.prayers.${p.prayer.prayer ?? 'dzuhur'}`),
              dates: datesText(p.dates, locale, more),
              blockers: p.blockers.join(', '),
            })}
          </p>
        </li>
      ))}
    </ul>
  );
}

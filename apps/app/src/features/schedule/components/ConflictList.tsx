import type { Conflict, Occurrence, PrayerConflict, Range } from '@lazy-breaker/core';
import { groupPrayerConflicts, suggestSlot } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { editHref } from '../lib/links';
import { formatClock, formatDay } from '../lib/time';

/** Ringkas daftar tanggal: tiga pertama + "dan N lainnya". */
function datesText(dates: readonly string[], locale: string, more: (n: number) => string): string {
  // "Jum 25 Des": tanpa koma supaya daftarnya terbaca, dan tidak terbelah di ujung baris.
  const shown = dates
    .slice(0, 3)
    .map((d) => formatDay(d, locale, 'short').replace(',', '').replaceAll(' ', '\u00a0'));
  return dates.length > 3 ? `${shown.join(', ')} ${more(dates.length - 3)}` : shown.join(', ');
}

/**
 * Daftar bentrok per pasangan event (03 §5 langkah 4) + sholat tanpa celah. `resolve` (halaman
 * Jadwal): beri saran jam kosong di hari yang sama dan tombol ke formulir ubah. Tanpa itu (di
 * formulir) daftarnya hanya memberi tahu, supaya isian yang belum disimpan tidak hilang.
 */
export function ConflictList({
  conflicts,
  prayers,
  resolve,
  timeZone,
}: {
  conflicts: readonly Conflict[];
  prayers: readonly PrayerConflict[];
  resolve?: { busy: readonly Occurrence[]; dayOf: (occurrence: Occurrence) => Range };
  timeZone: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const more = (count: number) => t('schedule.conflicts.more', { count });

  return (
    <ul className="divide-y">
      {conflicts.map((c) => {
        const first = c.overlaps[0];
        // Saran digeser untuk pihak yang prioritasnya lebih rendah (yang lebih mudah dipindah).
        const movable = first ? (first.a.priority <= first.b.priority ? first.a : first.b) : null;
        const slot =
          movable && resolve ? suggestSlot(movable, resolve.busy, resolve.dayOf(movable)) : null;
        const [who, sleep] = c.a.kind === 'sleep' ? [c.b, c.a] : [c.a, c.b];
        return (
          <ConflictRow
            key={c.pairKey}
            title={
              c.severity === 'sleep'
                ? t(
                    c.dates.length > 1
                      ? 'schedule.conflicts.sleepTotal'
                      : 'schedule.conflicts.sleepPair',
                    {
                      a: who.title,
                      time: formatMinutes(c.overlapMinutes, t),
                    },
                  )
                : t('schedule.conflicts.pair', { a: who.title, b: sleep.title })
            }
            label={t(`schedule.conflicts.severity.${c.severity}`)}
            serious={c.severity === 'hard'}
            dates={datesText(c.dates, locale, more)}
            href={movable && resolve ? editHref(movable) : null}
          >
            {slot && movable
              ? t('schedule.conflicts.suggest', {
                  title: movable.title,
                  start: formatClock(slot.start, timeZone, locale),
                  end: formatClock(slot.end, timeZone, locale),
                })
              : null}
          </ConflictRow>
        );
      })}
      {groupPrayerConflicts(prayers).map((p) => {
        const blocker = prayers.find((x) => x.prayer.key === p.prayer.key)?.blockers[0];
        return (
          <ConflictRow
            key={p.key}
            title={t(
              p.sleepOnly ? 'schedule.conflicts.prayerSleep' : 'schedule.conflicts.prayerNoGap',
              { prayer: t(`schedule.prayers.${p.prayer.prayer ?? 'dzuhur'}`) },
            )}
            label={t('schedule.conflicts.severity.prayer')}
            dates={datesText(p.dates, locale, more)}
            href={blocker && resolve ? editHref(blocker) : null}
          >
            {p.sleepOnly
              ? t('schedule.conflicts.wakeEarlier')
              : t('schedule.conflicts.blockedBy', { blockers: p.blockers.join(', ') })}
          </ConflictRow>
        );
      })}
    </ul>
  );
}

function ConflictRow({
  title,
  label,
  serious = false,
  dates,
  href,
  children,
}: {
  title: string;
  label: string;
  serious?: boolean;
  dates: string;
  href: string | null;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 py-4">
      {/* Kalimatnya panjang, jadi di HP tombolnya turun ke bawah, bukan menyempitkan teksnya. */}
      <div className="min-w-0 flex-[1_1_18rem] text-sm text-muted-foreground">
        <p className="mb-1 text-base leading-snug font-semibold text-pretty text-foreground">
          {title}
        </p>
        <p>
          <span className={cn('font-semibold', serious ? 'text-destructive' : 'text-foreground')}>
            {label}
          </span>{' '}
          {dates}
        </p>
        {children ? <p className="max-w-[70ch]">{children}</p> : null}
      </div>
      {href ? (
        <Button asChild variant="outline">
          <Link to={href}>{t('schedule.conflicts.change')}</Link>
        </Button>
      ) : null}
    </li>
  );
}

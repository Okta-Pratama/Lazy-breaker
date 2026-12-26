import {
  groupPrayerConflicts,
  type FoundConflicts,
  type Occurrence,
  type Range,
} from '@lazy-breaker/core';
import { Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Fold } from '@/shared/Fold';
import { ConflictList } from './ConflictList';

/** Yang perlu dibereskan dulu; yang lebih jauh dilipat (T47). */
export const NEAR_DAYS = 7;

const count = ({ pairs, prayers }: FoundConflicts) =>
  pairs.length + groupPrayerConflicts(prayers).length;

/** Daftar bentrok di bawah kalender. Tidak ada bentrok = tidak tampil. */
export function ConflictSection({
  near,
  later,
  busy,
  dayOf,
  timeZone,
  here,
}: {
  near: FoundConflicts;
  later: FoundConflicts;
  /** Semua kegiatan, untuk mencari jam kosong. */
  busy: readonly Occurrence[];
  dayOf: (occurrence: Occurrence) => Range;
  timeZone: string;
  /** Alamat kalender ini, untuk tombol Kembali di formulirnya. */
  here: string;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const laterCount = count(later);
  if (count(near) + laterCount === 0) return null;
  const list = ({ pairs, prayers }: FoundConflicts) => (
    <ConflictList
      conflicts={pairs}
      prayers={prayers}
      resolve={{ busy, dayOf, back: here }}
      timeZone={timeZone}
    />
  );
  return (
    <Section id="conflicts-title" title={t('schedule.conflicts.title')} className="mt-10 max-w-3xl">
      {count(near) > 0 ? (
        list(near)
      ) : (
        <p className="py-3 text-sm text-muted-foreground">
          {t('schedule.conflicts.none', { days: NEAR_DAYS })}
        </p>
      )}
      {laterCount > 0 ? (
        <>
          <Fold open={open} onToggle={() => setOpen((v) => !v)} className="border-t">
            {t('schedule.conflicts.later', { count: laterCount, days: NEAR_DAYS })}
          </Fold>
          {open ? <div className="border-t">{list(later)}</div> : null}
        </>
      ) : null}
    </Section>
  );
}

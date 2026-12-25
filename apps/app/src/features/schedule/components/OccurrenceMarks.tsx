import { AlarmClock, Lock, Vibrate, VolumeX, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Mark } from '../lib/use-marks';

const MARKS: Record<Mark, { icon: LucideIcon; labelKey: string }> = {
  locks: { icon: Lock, labelKey: 'guard.during.locks' },
  silent: { icon: VolumeX, labelKey: 'guard.during.silent' },
  vibrate: { icon: Vibrate, labelKey: 'guard.during.vibrate' },
  alarm: { icon: AlarmClock, labelKey: 'schedule.form.marks.alarm' },
};
const ORDER = Object.keys(MARKS) as Mark[];

export function OccurrenceMarks({ marks }: { marks: readonly Mark[] }) {
  const { t } = useTranslation();
  if (marks.length === 0) return null;
  return (
    <>
      {/* Spasi biasa: tandanya tidak menjorok kalau turun baris. */}{' '}
      <span className="inline-flex gap-1.5 pl-0.5 align-[-0.125em] text-muted-foreground">
        {marks.map((mark) => {
          const { icon: Icon, labelKey } = MARKS[mark];
          return (
            <Icon
              key={mark}
              role="img"
              aria-label={t(labelKey)}
              className="size-3.5"
              strokeWidth={1.75}
            />
          );
        })}
      </span>
    </>
  );
}

/** Arti ikon yang sedang tampil. Tanpa ini artinya hanya diketahui pembaca layar. */
export function MarkLegend({ marks }: { marks: Iterable<Mark> }) {
  const { t } = useTranslation();
  const shown = new Set(marks);
  if (shown.size === 0) return null;
  return (
    <ul aria-hidden="true" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
      {ORDER.filter((mark) => shown.has(mark)).map((mark) => {
        const { icon: Icon, labelKey } = MARKS[mark];
        return (
          <li key={mark} className="flex items-center gap-2">
            <Icon className="size-3.5" strokeWidth={1.75} />
            {t(labelKey)}
          </li>
        );
      })}
    </ul>
  );
}

import type { DayOptions, LocalDay, LogDay, RowOf } from '@lazy-breaker/core';
import { addDays } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { formatClock } from '@/features/schedule';
import { Fold } from '@/shared/Fold';
import type { SessionName } from '../lib/session-names';
import { formatSpent } from '../lib/spent';
import { dateLabel } from '../lib/stats-format';
import { useTimerStore } from '../lib/timer-store';

type Session = RowOf<'activity_sessions'>;

/** Yang dibutuhkan tiap baris catatan waktu. */
export interface LogProps {
  names: (session: Session) => SessionName;
  options: DayOptions;
  onEdit: (session: Session) => void;
}

const MORE_DAYS = 7;

/** Satu hari yang terbuka: totalnya di kanan judul, lalu isinya. */
export function LogSection({
  group,
  today,
  children,
  ...props
}: LogProps & {
  group: LogDay<Session>;
  today: LocalDay;
  /** Di bawah daftarnya. */
  children?: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const label =
    group.day === today
      ? t('focus.log.today')
      : group.day === addDays(today, -1)
        ? t('focus.log.yesterday')
        : dateLabel(group.day, i18n.language);
  return (
    <Section
      id={`log-${group.day}`}
      title={label}
      action={
        group.seconds > 0 ? (
          <span className="text-sm text-muted-foreground tabular-nums">
            {formatSpent(group.seconds, t)}
          </span>
        ) : null
      }
    >
      {group.entries.length > 0 ? (
        <LogRows entries={group.entries} {...props} />
      ) : (
        <p className="border-t py-4 text-sm text-muted-foreground">{t('focus.log.nothingToday')}</p>
      )}
      {children}
    </Section>
  );
}

/** Hari-hari sebelumnya: satu baris per hari, isinya dibuka bila perlu. */
export function OlderDays({ days, ...props }: LogProps & { days: readonly LogDay<Session>[] }) {
  const { t, i18n } = useTranslation();
  const [count, setCount] = useState(MORE_DAYS);
  const [open, setOpen] = useState<LocalDay | null>(null);
  return (
    <Section id="log-older" title={t('focus.log.older')}>
      <ul className="divide-y border-y">
        {days.slice(0, count).map((group) => (
          <li key={group.day}>
            <Fold
              open={open === group.day}
              onToggle={() => setOpen(open === group.day ? null : group.day)}
            >
              <span className="flex justify-between gap-4">
                <span className="text-foreground">{dateLabel(group.day, i18n.language)}</span>{' '}
                <span className="tabular-nums">{formatSpent(group.seconds, t)}</span>
              </span>
            </Fold>
            {open === group.day ? <LogRows entries={group.entries} {...props} /> : null}
          </li>
        ))}
        {days.length > count ? (
          <li>
            <Fold open={false} onToggle={() => setCount((n) => n + MORE_DAYS)}>
              {t('focus.log.more')}
            </Fold>
          </li>
        ) : null}
      </ul>
    </Section>
  );
}

/** Bentuk barisnya sama dengan Jadwal: jam, apa, berapa lama, lalu satu tombol. */
function LogRows({ entries, names, options, onEdit }: LogProps & { entries: readonly Session[] }) {
  const { t, i18n } = useTranslation();
  const requestStart = useTimerStore((s) => s.requestStart);
  return (
    <ul className="divide-y border-t last:border-b">
      {entries.map((session) => {
        const { title, about } = names(session);
        const note = [
          ...about,
          ...(session.source === 'manual' ? [t('focus.log.byHand')] : []),
        ].join(', ');
        return (
          <ListRow
            key={session.id}
            lead={formatClock(new Date(session.started_at), options.timeZone, i18n.language)}
            title={
              <button
                type="button"
                aria-label={t('focus.log.edit', { title })}
                className={`text-left wrap-break-word ${ROW_LINK_CLASS}`}
                onClick={() => onEdit(session)}
              >
                {title}
              </button>
            }
            note={note}
            column
            trailing={formatSpent(session.active_seconds ?? 0, t)}
            control={
              <Button
                variant="ghost"
                size="icon"
                className="z-10 -my-2 -mr-3 text-muted-foreground"
                aria-label={t('focus.log.resume', { title })}
                onClick={() =>
                  requestStart({
                    cardId: session.card_id,
                    activityTypeId: session.activity_type_id,
                    spaceId: session.space_id,
                    immediate: true,
                    note: session.note,
                  })
                }
              >
                <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
              </Button>
            }
          />
        );
      })}
    </ul>
  );
}

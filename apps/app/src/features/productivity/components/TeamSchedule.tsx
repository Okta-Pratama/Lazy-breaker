import { localTimeOf, type RowOf } from '@lazy-breaker/core';
import { ListRow, ROW_LINK_CLASS, Skeleton } from '@lazy-breaker/ui';
import { useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDay } from '@/features/schedule';
import { useMemberNames, type ActiveSpace } from '@/features/spaces';
import { teamDeadlines } from '../lib/deadlines';
import { formatDueParts } from '../lib/format';
import { useAllCards, useBoards, useDayOptions } from '../lib/hooks';
import { useNow } from '../lib/use-now';

/**
 * Tab "Jadwal" di ruang tim: tenggat tugas ruang itu. Jadwal pribadi tidak pernah tampil di sini,
 * jadi ada pintu kembali ke Ruang Pribadi supaya tidak dikira hilang.
 */
export function TeamSchedule({ active }: { active: ActiveSpace }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const spaceId = active.space.id;
  const cards = useAllCards();
  const boards = useBoards(spaceId);
  const options = useDayOptions();
  const now = useNow();
  const nameOf = useMemberNames(spaceId);
  const timeZone = options?.timeZone;
  const due = useMemo(
    () => (cards && boards && timeZone ? teamDeadlines(cards, boards, now, timeZone) : null),
    [cards, boards, now, timeZone],
  );
  if (!due || !timeZone) return <Skeleton className="h-32 w-full" aria-busy="true" />;

  const today = localTimeOf(now, timeZone).day;
  const row = (card: RowOf<'cards'>, late: boolean) => {
    const { weekday, date, time } = formatDueParts(card.due_at ?? '', timeZone, locale);
    const details = [
      late ? `${date}, ${time}` : null,
      card.assignee_id ? nameOf(card.assignee_id) : t('focus.teamSchedule.unassigned'),
      boards?.find((b) => b.id === card.board_id)?.title,
    ];
    return (
      <ListRow
        key={card.id}
        lead={late ? weekday : time}
        title={
          <Link to={`/focus/boards/${card.board_id}?card=${card.id}`} className={ROW_LINK_CLASS}>
            {card.title}
          </Link>
        }
        note={details.filter(Boolean).join(', ')}
      />
    );
  };

  return (
    <div className="flex flex-col gap-8 lg:gap-10">
      <p className="text-sm text-muted-foreground">
        {t('focus.teamSchedule.hint')}{' '}
        <button
          type="button"
          className="font-medium text-foreground underline-offset-4 hover:underline"
          onClick={() => active.setActive(null)}
        >
          {t('focus.teamSchedule.mine')}
        </button>
      </p>
      {due.late.length > 0 ? (
        <DayGroup id="late" title={t('focus.teamSchedule.late')} alert>
          {due.late.map((card) => row(card, true))}
        </DayGroup>
      ) : null}
      {due.days.map(({ day, cards: list }) => (
        <DayGroup
          key={day}
          id={day}
          title={formatDay(day, locale)}
          note={day === today ? t('schedule.todayButton') : undefined}
        >
          {list.map((card) => row(card, false))}
        </DayGroup>
      ))}
      {due.late.length + due.days.length === 0 ? (
        <p className="text-sm">{t('focus.teamSchedule.empty')}</p>
      ) : null}
    </div>
  );
}

/** Susunannya sama dengan Agenda: di PC tanggalnya punya kolom sendiri. */
function DayGroup({
  id,
  title,
  note,
  alert = false,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  alert?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`due-${id}`}
      className="lg:grid lg:grid-cols-[200px_minmax(0,40rem)] lg:gap-x-14"
    >
      <div className="mb-1 flex flex-wrap items-baseline gap-x-2 lg:block lg:pt-3">
        <h2
          id={`due-${id}`}
          className={
            alert
              ? 'text-base leading-snug font-semibold tracking-tight text-destructive'
              : 'text-base leading-snug font-semibold tracking-tight'
          }
        >
          {title}
        </h2>
        {note ? <p className="text-sm font-medium text-sky">{note}</p> : null}
      </div>
      <ul className="divide-y">{children}</ul>
    </section>
  );
}

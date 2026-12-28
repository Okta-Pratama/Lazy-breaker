import { can, expandMeetings, localTimeOf, type Occurrence, type RowOf } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS, Skeleton } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  describeReplies,
  formatClock,
  formatDay,
  useMeetingReplies,
  useScheduleRows,
} from '@/features/schedule';
import { useMemberNames, useSpaceMembers, type MySpace } from '@/features/spaces';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import { teamDeadlines } from '../lib/deadlines';
import { formatDueParts } from '../lib/format';
import { useAllCards, useBoards, useDayOptions } from '../lib/hooks';
import { useNow } from '../lib/use-now';

/** Rapat harian tidak boleh memenuhi layar; pengulangannya tetap terbaca di halaman rapatnya. */
const MEETING_DAYS = 14;

/**
 * Tab "Rapat" di halaman tim: rapat tim itu, bersama tenggat tugasnya. Jadwal pribadi anggota tidak
 * pernah tampil di sini.
 */
export function TeamSchedule({
  mine,
  actions,
}: {
  mine: MySpace;
  /** Tempat tombolnya di PC, sebaris dengan tab. */
  actions: HTMLElement | null;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const spaceId = mine.space.id;
  const back: BackState = { back: `/spaces/${spaceId}?view=meetings` };
  const cards = useAllCards();
  const boards = useBoards(spaceId);
  const options = useDayOptions();
  const now = useNow();
  const nameOf = useMemberNames(spaceId);
  const members = useSpaceMembers(spaceId);
  const replies = useMeetingReplies(spaceId);
  const schedule = useScheduleRows();
  const wide = useMediaQuery('(min-width: 1024px)');
  const timeZone = options?.timeZone;
  const due = useMemo(
    () => (cards && boards && timeZone ? teamDeadlines(cards, boards, now, timeZone) : null),
    [cards, boards, now, timeZone],
  );
  const meetings = useMemo(
    () =>
      expandMeetings(schedule?.meetings.filter((m) => m.meeting.space_id === spaceId) ?? [], {
        start: now,
        end: new Date(now.getTime() + MEETING_DAYS * 24 * 3_600_000),
      }),
    [schedule, spaceId, now],
  );
  if (!due || !timeZone || !schedule) return <Skeleton className="h-32 w-full" aria-busy="true" />;

  const today = localTimeOf(now, timeZone).day;
  const row = (card: RowOf<'cards'>, late: boolean) => {
    const { weekday, date, time } = formatDueParts(card.due_at ?? '', timeZone, locale);
    const details = [
      late ? `${date}, ${time}` : null,
      card.assignee_id ? nameOf(card.assignee_id) : t('focus.teamSchedule.unassigned'),
      // Tim hanya punya satu papan; namanya baru berguna bila tim lama punya lebih.
      boards && boards.length > 1 ? boards.find((b) => b.id === card.board_id)?.title : null,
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

  const memberIds = new Set(members?.map((m) => m.user_id));
  const meetingRow = (o: Occurrence) =>
    o.meeting ? (
      <ListRow
        key={o.key}
        lead={formatClock(o.start, timeZone, locale)}
        title={
          <Link
            to={`/schedule/meeting/${o.meeting.id}?date=${o.date}`}
            state={back}
            className={ROW_LINK_CLASS}
          >
            {o.title}
          </Link>
        }
        note={t('meetings.teamNote', {
          replies: describeReplies(replies?.get(o.meeting.id), memberIds, t),
        })}
      />
    ) : null;
  /** Rapat dan tenggat hari itu, urut jamnya. */
  const rowsOn = (day: string) =>
    [
      ...meetings
        .filter((o) => localTimeOf(o.start, timeZone).day === day)
        .map((o) => ({ at: o.start.getTime(), node: meetingRow(o) })),
      ...(due.days.find((d) => d.day === day)?.cards ?? []).map((card) => ({
        at: Date.parse(card.due_at ?? ''),
        node: row(card, false),
      })),
    ]
      .sort((a, b) => a.at - b.at)
      .map(({ node }) => node);
  const days = [
    ...new Set([
      ...due.days.map((d) => d.day),
      ...meetings.map((o) => localTimeOf(o.start, timeZone).day),
    ]),
  ].sort();
  const create = can(mine.role, 'edit_content') ? (
    <Button asChild className="shrink-0">
      <Link to={`/schedule/meeting/new?space=${spaceId}`} state={back}>
        <Plus aria-hidden="true" strokeWidth={1.75} />
        {t('meetings.create')}
      </Link>
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-8 lg:gap-10">
      {wide && actions ? createPortal(create, actions) : null}
      <p className="text-sm text-muted-foreground">{t('focus.teamSchedule.hint')}</p>
      {wide ? null : create}
      {due.late.length > 0 ? (
        <DayGroup id="late" title={t('focus.teamSchedule.late')} alert>
          {due.late.map((card) => row(card, true))}
        </DayGroup>
      ) : null}
      {days.map((day) => (
        <DayGroup
          key={day}
          id={day}
          title={formatDay(day, locale)}
          note={day === today ? t('schedule.todayButton') : undefined}
        >
          {rowsOn(day)}
        </DayGroup>
      ))}
      {due.late.length + days.length === 0 ? (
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

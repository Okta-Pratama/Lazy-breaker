import {
  can,
  detectConflicts,
  expandMeetings,
  suggestedStart,
  type MeetingAnswer,
  type MeetingEntry,
} from '@lazy-breaker/core';
import { Button, ConfirmDialog, EmptyState, Section, Skeleton } from '@lazy-breaker/ui';
import { CalendarRange, ExternalLink, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useMeetingAlarms, useSetMeetingAlarm } from '@/app/data/meeting-alarms';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useMemberNames, useMySpace, useSpaceMembers } from '@/features/spaces';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { Page, PAGE_CLASS } from '@/shared/Page';
import { useBackState, useBackTo } from '@/shared/use-back-to';
import { useUndoable } from '@/shared/use-undoable';
import { ConflictList } from '../components/ConflictList';
import { MeetingForm } from '../components/MeetingForm';
import { describeReminder, describeRepeat } from '../lib/describe';
import { computeAll, useNow, useScheduleContext, useScheduleRows } from '../lib/hooks';
import {
  ANSWERS,
  meetingFields,
  meetingToDraft,
  newMeetingDraft,
  useMeetingReplies,
  type MeetingDraft,
} from '../lib/meetings';
import { dayFromParams } from '../lib/prefill';
import { currentLocalDay, daysRange, formatClock, formatDay, otherZoneClock } from '../lib/time';

const ALARM_CHOICES = ['off', '0', '10', '30'] as const;
type AlarmChoice = (typeof ALARM_CHOICES)[number];

function Loading() {
  return (
    <div className={PAGE_CLASS} aria-busy="true">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}

function NotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const home = useBackTo('/focus');
  return (
    <Page title={t('meetings.title')} backTo={home}>
      <EmptyState
        icon={CalendarRange}
        title={t('meetings.notFound')}
        description={t('meetings.notFoundHint')}
        action={{
          label: t('schedule.detail.toList'),
          onClick: () => void navigate('/focus?view=schedule'),
        }}
      />
    </Page>
  );
}

/** `/schedule/meeting/new?space=ID`, dibuka dari tab Jadwal ruang tim. */
export function NewMeetingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const origin = useBackState();
  const home = origin?.back ?? '/focus';
  const mine = useMySpace(params.get('space') ?? undefined);
  const ctx = useScheduleContext();
  const meetings = useRepository('space_meetings');
  const replies = useRepository('space_meeting_replies');

  if (mine === undefined || !ctx || !meetings || !replies) return <Loading />;
  if (mine?.kind !== 'team' || !can(mine.role, 'edit_content')) return <NotFound />;
  const spaceId = mine.space.id;

  async function create(draft: MeetingDraft) {
    if (!meetings || !replies || !ctx) return;
    const row = await meetings.create({ space_id: spaceId, ...meetingFields(draft, ctx.timeZone) });
    // Yang mengundang tentu datang; masih bisa diubah.
    await replies.create({ space_id: spaceId, meeting_id: row.id, answer: 'yes' });
    void navigate(`/schedule/meeting/${row.id}`, { replace: true, state: origin });
  }

  return (
    <Page
      title={t('meetings.create')}
      backTo={home}
      description={t('meetings.createFor', { space: mine.space.name })}
    >
      <MeetingForm
        initial={newMeetingDraft(suggestedStart(new Date(), ctx.timeZone, dayFromParams(params)))}
        submitLabel={t('meetings.create')}
        onSubmit={create}
        onCancel={() => void navigate(home)}
      />
    </Page>
  );
}

export function MeetingPage() {
  const { id } = useParams<{ id: string }>();
  const rows = useScheduleRows();
  if (!rows) return <Loading />;
  const entry = rows.meetings.find((m) => m.meeting.id === id);
  return entry ? <MeetingDetail key={entry.meeting.id} entry={entry} /> : <NotFound />;
}

function MeetingDetail({ entry }: { entry: MeetingEntry }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const { meeting, spaceName, answer } = entry;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const origin = useBackState();
  const home = origin?.back ?? '/focus';
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow(60_000);
  const mine = useMySpace(meeting.space_id);
  const meetings = useRepository('space_meetings');
  const undoable = useUndoable();
  // Di alamatnya, supaya tombol Kembali di formulir benar-benar menutup formulirnya.
  const editing = params.get('edit') === '1';
  const setEditing = (on: boolean) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (on) next.set('edit', '1');
        else next.delete('edit');
        return next;
      },
      { replace: true, state: origin },
    );
  const [confirmDelete, setConfirmDelete] = useState(false);

  /** Kejadian yang dibuka (`?date=`), atau yang berikutnya. */
  const occurrence = useMemo(() => {
    if (!ctx) return null;
    const date = params.get('date');
    const day = date ?? currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const all = expandMeetings([entry], daysRange(day, 400, ctx.timeZone, ctx.dayStart));
    return (
      all.find((o) => (date ? o.date === date : o.end > now)) ??
      expandMeetings([entry], daysRange(meeting.start_date, 2, ctx.timeZone, ctx.dayStart))[0] ??
      null
    );
  }, [ctx, entry, meeting.start_date, now, params]);

  const conflicts = useMemo(() => {
    if (!rows || !ctx) return [];
    const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = daysRange(today, ctx.settings.conflictLookaheadDays, ctx.timeZone, ctx.dayStart);
    return detectConflicts(computeAll(rows, ctx, range)).filter((c) =>
      c.overlaps.some((o) => o.a.meeting?.id === meeting.id || o.b.meeting?.id === meeting.id),
    );
  }, [rows, ctx, now, meeting.id]);

  if (!ctx || mine === undefined) return <Loading />;
  const editor = can(mine?.role, 'edit_content');

  if (editing && editor) {
    return (
      <Page
        title={t('meetings.edit')}
        backTo={`/schedule/meeting/${meeting.id}`}
        backState={origin}
      >
        <MeetingForm
          initial={meetingToDraft(meeting)}
          submitLabel={t('schedule.form.save')}
          onSubmit={async (draft) => {
            // Zona waktunya tetap milik pembuat, supaya jamnya tidak bergeser saat diubah dari kota lain.
            await meetings?.update(meeting.id, meetingFields(draft, meeting.timezone));
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </Page>
    );
  }

  const clock = (at: Date) => formatClock(at, ctx.timeZone, locale);
  const zone = occurrence ? otherZoneClock(occurrence, ctx.timeZone, locale) : null;
  const info = [
    occurrence
      ? [
          t('schedule.detail.time'),
          `${clock(occurrence.start)} ${t('schedule.until', { time: clock(occurrence.end) })}${zone ? ` (${zone})` : ''}`,
        ]
      : null,
    meeting.rrule ? [t('schedule.form.repeat'), describeRepeat(meeting, locale, t)] : null,
    meeting.location ? [t('meetings.place'), meeting.location] : null,
  ].filter((row): row is [string, string] => row !== null);

  return (
    <Page
      title={meeting.title}
      backTo={home}
      description={[
        spaceName,
        occurrence
          ? formatDay(currentLocalDay(occurrence.start, ctx.timeZone, '00:00'), locale)
          : null,
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <div className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-8">
          <dl className="divide-y border-y">
            {info.map(([k, v]) => (
              <div key={k} className="flex flex-wrap gap-x-4 gap-y-1 py-4 lg:py-3">
                <dt className="w-full shrink-0 text-muted-foreground sm:w-40">{k}</dt>
                <dd className="min-w-0 flex-[1_1_10rem] font-medium wrap-break-word">{v}</dd>
              </div>
            ))}
          </dl>
          {meeting.link ? (
            <Button asChild size="lg" className="self-start max-sm:w-full">
              <a href={meeting.link} target="_blank" rel="noopener noreferrer">
                <ExternalLink aria-hidden="true" strokeWidth={1.75} />
                {t('meetings.join')}
              </a>
            </Button>
          ) : null}
          <MyAnswer entry={entry} />
          {answer === 'no' ? null : <MyAlarm meetingId={meeting.id} />}
          {conflicts.length > 0 ? (
            <Section id="meeting-conflicts" title={t('meetings.conflicts')}>
              <ConflictList conflicts={conflicts} prayers={[]} timeZone={ctx.timeZone} />
            </Section>
          ) : null}
        </div>
        <Replies entry={entry} />
      </div>
      {editor ? (
        <div className="mt-10 flex flex-wrap gap-4">
          <Button size="lg" variant="outline" onClick={() => setEditing(true)}>
            {t('meetings.edit')}
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 aria-hidden="true" strokeWidth={1.75} />
            {t('schedule.detail.delete')}
          </Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('schedule.detail.deleteTitle', { title: meeting.title })}
        description={t('meetings.deleteDescription')}
        confirmLabel={t('schedule.detail.delete')}
        cancelLabel={t('schedule.form.cancel')}
        destructive
        onConfirm={() => {
          setConfirmDelete(false);
          if (!meetings) return;
          undoable(meeting.title, ['space_meetings'], () => meetings.softDelete(meeting.id))
            .then(() => navigate(home, { replace: true }))
            .catch((error: unknown) => console.error('Rapat gagal dihapus', error));
        }}
      />
    </Page>
  );
}

function MyAnswer({ entry: { meeting, answer } }: { entry: MeetingEntry }) {
  const { t } = useTranslation();
  const replies = useRepository('space_meeting_replies');
  return (
    <div className="flex flex-col gap-2">
      <ChoiceGroup<MeetingAnswer | ''>
        name="meeting-answer"
        legend={t('meetings.ask')}
        value={answer ?? ''}
        onChange={(next) => {
          if (next === '') return;
          replies
            ?.create({ space_id: meeting.space_id, meeting_id: meeting.id, answer: next })
            .catch((error: unknown) => console.error('Jawaban gagal disimpan', error));
        }}
        options={ANSWERS.map((a) => ({ value: a, labelKey: `meetings.answer.${a}` }))}
      />
      <p className="text-sm text-muted-foreground">
        {t(answer === 'no' ? 'meetings.declinedHint' : 'meetings.answerHint')}
      </p>
    </div>
  );
}

function MyAlarm({ meetingId }: { meetingId: string }) {
  const { t } = useTranslation();
  const { wakeAlarm } = usePlatform();
  const alarms = useMeetingAlarms();
  const setAlarm = useSetMeetingAlarm();
  if (!alarms) return null;
  const minutes = alarms[meetingId];
  const value =
    minutes === undefined ? 'off' : (ALARM_CHOICES.find((c) => c === String(minutes)) ?? '10');
  return (
    <div className="flex flex-col gap-2">
      <ChoiceGroup<AlarmChoice>
        name="meeting-alarm"
        legend={t('meetings.alarm.title')}
        value={value}
        onChange={(next) => {
          setAlarm(meetingId, next === 'off' ? null : Number(next)).catch((error: unknown) =>
            console.error('Alarm rapat gagal disimpan', error),
          );
        }}
        options={ALARM_CHOICES.map((c) => ({
          value: c,
          label:
            c === 'off'
              ? t('meetings.alarm.off')
              : c === '0'
                ? t('schedule.form.reminderAtStart')
                : describeReminder(Number(c), t),
        }))}
      />
      <p className="text-sm text-muted-foreground">
        {t(wakeAlarm.isSupported() ? 'meetings.alarm.hint' : 'meetings.alarm.phoneOnly')}
      </p>
    </div>
  );
}

/** Jawaban seluruh anggota; yang belum menjawab disebut juga supaya bisa diingatkan. */
function Replies({ entry: { meeting } }: { entry: MeetingEntry }) {
  const { t } = useTranslation();
  const members = useSpaceMembers(meeting.space_id);
  const replies = useMeetingReplies(meeting.space_id);
  const nameOf = useMemberNames(meeting.space_id);
  if (!members || !replies) return <Skeleton className="h-32 w-full" aria-busy="true" />;
  const given = replies.get(meeting.id);
  const groups = [...ANSWERS, null].map((answer) => ({
    answer,
    names: members
      .filter((m) => (given?.get(m.user_id) ?? null) === answer)
      .map((m) => nameOf(m.user_id)),
  }));
  return (
    <Section id="meeting-replies" title={t('meetings.replies')}>
      <dl className="divide-y">
        {groups
          .filter((g) => g.names.length > 0)
          .map(({ answer, names }) => (
            <div key={answer ?? 'none'} className="py-3">
              <dt className="text-sm text-muted-foreground">
                {t(`meetings.group.${answer ?? 'none'}`, { count: names.length })}
              </dt>
              <dd className="font-medium wrap-break-word">{names.join(', ')}</dd>
            </div>
          ))}
      </dl>
    </Section>
  );
}

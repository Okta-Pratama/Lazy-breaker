import { formatMinutes } from '@/shared/format-minutes';
import { dueStatus, parseChecklist, type DayOptions, type RowOf } from '@lazy-breaker/core';
import { Badge, Button, cn } from '@lazy-breaker/ui';
import { AlignLeft, CheckSquare, Clock, Paperclip, Play } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FrameCover } from '@/features/workspace';
import { DoneToggle } from '@/shared/DoneToggle';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { useAttachmentImage, useCardFiles } from '../lib/card-files';
import { useCardPeople } from '../lib/card-people';
import { dueLabel } from '../lib/due-label';
import { formatSpent } from '../lib/spent';
import { RunningClock } from './RunningClock';

const dueTone = {
  overdue: 'font-medium text-destructive',
  today: 'font-medium text-sky',
  week: '',
  later: '',
} as const;

/** Satu keterangan kecil di kartu: ikon dan angkanya. */
function Fact({
  icon: Icon,
  label,
  className,
  children,
}: {
  icon: typeof Clock;
  /** Untuk pembaca layar, bila angkanya saja tidak menjelaskan. */
  label?: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <span aria-label={label} className={cn('flex items-center gap-1', className)}>
      <Icon aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      {children}
    </span>
  );
}

/** Isi kartu (dipakai di kolom dan di overlay saat digeser). */
export function CardTile({
  card,
  now,
  options,
  handle,
  onOpen,
  onToggle,
  onStart,
  dragging = false,
  spentSeconds = 0,
  running = false,
  place = null,
}: {
  card: RowOf<'cards'>;
  now: Date;
  options: DayOptions;
  /** Pegangan untuk keyboard; hanya terlihat saat difokus. */
  handle?: ReactNode;
  onOpen?: () => void;
  /** Lingkaran selesai; tidak ada bila papannya tidak punya kolom selesai. */
  onToggle?: (() => void) | undefined;
  /** ▶ Mulai sesi dari kartu (05 §2); tidak tampil untuk kartu selesai. */
  onStart?: (() => void) | undefined;
  dragging?: boolean;
  /** Total waktu kerja kartu dari catatan waktu (About #86). */
  spentSeconds?: number;
  /** Timer sedang berjalan untuk kartu ini. */
  running?: boolean;
  /** Nama timnya, bila kartunya tampil di luar papan tim itu. */
  place?: string | null;
}) {
  const { t, i18n } = useTranslation();
  const checklist = parseChecklist(card.checklist);
  const checked = checklist.filter((i) => i.done).length;
  const done = card.completed_at !== null;
  const status = done ? null : dueStatus(card.due_at, now, options);
  const files = useCardFiles(card.id);
  // Gambar yang dipilih sendiri dari papan tulis didahulukan daripada lampiran.
  const cover = useAttachmentImage(card.linked_whiteboard_frame_id ? null : (files?.cover ?? null));
  const people = useCardPeople();
  const assignee =
    people && card.assignee_id
      ? { name: people.nameOf(card.assignee_id), face: people.faceOf(card.assignee_id) }
      : null;
  const mine = people !== null && card.assignee_id === people.me;
  const spent = spentSeconds >= 60 ? formatSpent(spentSeconds, t) : null;
  const estimate = card.estimate_minutes ? formatMinutes(card.estimate_minutes, t) : null;
  // Yang bisa dibaca sebagai kata ditulis sebagai kata; ikon hanya untuk yang tinggal angkanya.
  const words = [
    ...(place ? [{ text: place, tone: '' }] : []),
    ...(status && card.due_at
      ? [{ text: dueLabel(card.due_at, now, options, i18n.language, t), tone: dueTone[status] }]
      : []),
    ...(card.priority === 3 && !done
      ? [{ text: t('focus.card.important'), tone: 'font-medium text-foreground' }]
      : []),
  ];
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border bg-card text-card-foreground shadow-xs transition-shadow hover:shadow-sm',
        dragging && 'shadow-lg ring-2 ring-ring',
        // Di papan tim, milikku bertepi biru supaya langsung terlihat di antara milik orang lain.
        (running || mine) && 'border-sky',
      )}
    >
      {card.linked_whiteboard_frame_id ? (
        // Tombol utama di bawahnya sudah membuka kartu; sampul hanya memperluas daerah ketuknya.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={onOpen}
          className="block w-full cursor-pointer border-b"
        >
          <FrameCover frameId={card.linked_whiteboard_frame_id} size="card" />
        </button>
      ) : cover ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={onOpen}
          className="block w-full cursor-pointer border-b bg-muted"
        >
          <img src={cover} alt="" draggable={false} className="h-32 w-full object-cover" />
        </button>
      ) : null}
      <div className="flex items-start gap-3 px-3">
        {onToggle ? (
          <DoneToggle
            done={done}
            label={t('focus.tasks.complete', { title: card.title })}
            onToggle={onToggle}
            className="-mb-3 -ml-[0.6875rem] mt-px -mr-[0.6875rem]"
          />
        ) : null}
        <button
          type="button"
          onClick={onOpen}
          aria-label={t('focus.card.open', { title: card.title })}
          className="flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-start gap-1 py-3 text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
        >
          {card.labels.length > 0 ? (
            <span className="flex max-w-full flex-wrap gap-1">
              {card.labels.map((label) => (
                <Badge key={label} variant="secondary" className="max-w-full text-xs">
                  <span className="truncate">{label}</span>
                </Badge>
              ))}
            </span>
          ) : null}
          <span
            className={cn(
              'max-w-full leading-snug font-medium break-words sm:text-[0.9375rem]',
              done && 'font-normal text-muted-foreground line-through',
            )}
          >
            {card.title}
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground tabular-nums empty:hidden">
            {words.length > 0 ? (
              <span>
                {words.map((word, i) => (
                  <Fragment key={word.text}>
                    {i > 0 ? ', ' : null}
                    <span className={cn(word.text !== place && 'whitespace-nowrap', word.tone)}>
                      {word.text}
                    </span>
                  </Fragment>
                ))}
              </span>
            ) : null}
            {card.description ? (
              <span role="img" aria-label={t('focus.card.hasDescription')}>
                <AlignLeft aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              </span>
            ) : null}
            {files ? (
              <Fact icon={Paperclip} label={t('focus.card.files.count', { total: files.count })}>
                {files.count}
              </Fact>
            ) : null}
            {checklist.length > 0 ? (
              <Fact
                icon={CheckSquare}
                className={
                  checked === checklist.length
                    ? 'rounded-sm bg-sky/15 px-1.5 py-0.5 font-medium text-sky'
                    : undefined
                }
                label={t('focus.card.checklistLabel', { done: checked, total: checklist.length })}
              >
                {checked}/{checklist.length}
              </Fact>
            ) : null}
            {running ? <RunningClock /> : null}
            {spent && !running ? (
              <Fact icon={Clock} label={t('focus.log.cardTime', { time: spent })}>
                {estimate ? t('focus.card.spentOf', { spent, estimate }) : spent}
              </Fact>
            ) : estimate && !done ? (
              <Fact icon={Clock}>{t('focus.card.estimated', { time: estimate })}</Fact>
            ) : null}
          </span>
        </button>
        {onStart && !done && !running ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('focus.timer.startCard', { title: card.title })}
            onClick={onStart}
            className="z-10 mt-0.5 -mr-2 text-sky"
          >
            <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </Button>
        ) : null}
      </div>
      {people ? (
        <div
          className={cn(
            'flex items-center gap-2 border-t px-3 py-2 text-sm',
            mine ? 'bg-sky-soft font-medium text-sky' : 'text-muted-foreground',
          )}
        >
          {assignee ? (
            <span
              role="img"
              aria-label={`${t('spaces.assignee.label')} ${assignee.name}`}
              className="flex min-w-0 items-center gap-2"
            >
              <ProfilePhoto
                path={assignee.face.path}
                name={assignee.face.name}
                className="size-6 text-[0.625rem]"
              />
              <span className={cn('min-w-0 truncate', !mine && 'text-foreground')}>
                {mine ? t('focus.who.you') : assignee.name}
              </span>
            </span>
          ) : (
            <>
              <span
                aria-hidden="true"
                className="size-6 shrink-0 rounded-full border border-dashed border-muted-foreground"
              />
              {t('focus.who.free')}
            </>
          )}
        </div>
      ) : null}
      {handle}
    </div>
  );
}

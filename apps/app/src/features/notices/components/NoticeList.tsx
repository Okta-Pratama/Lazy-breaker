import {
  filterNotices,
  groupNotices,
  NOTICE_FILTERS,
  noticeDay,
  noticeToMention,
  type Notice,
  type NoticeFilter,
} from '@lazy-breaker/core';
import { Button, cn, ROW_LINK_CLASS, Section, Skeleton } from '@lazy-breaker/ui';
import { useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { markNoticeRead } from '@/app/data/notices';
import type { BackState } from '@/shared/use-back-to';
import { useNotices } from '../lib/use-notices';
import { Mailbox } from './Mailbox';
import { MarkAllRead } from './MarkAllRead';
import { Stamp } from './Stamp';

/** Jadwal di antara pemberitahuan lain cukup yang terakhir; sisanya di saringannya sendiri. */
const SCHEDULE_ROWS = 4;

/** Isi yang sama untuk halaman di HP dan panel di PC. */
export function NoticeList({ back, onOpen }: { back: string; onOpen?: () => void }) {
  const { t, i18n } = useTranslation();
  const { db } = useData();
  const notices = useNotices();
  const [filter, setFilter] = useState<NoticeFilter>('all');
  const filters = useRef<HTMLFieldSetElement>(null);
  if (!notices) return <Skeleton className="h-72 w-full rounded-lg" />;
  const { list, read, now, timeZone } = notices;
  const all = groupNotices(list, read);
  const { fresh, schedule, past } = groupNotices(filterNotices(list, filter), read);

  const open = (notice: Notice) => {
    markNoticeRead(db, notice.id).catch((error: unknown) =>
      console.warn('Tanda dibaca gagal disimpan', error),
    );
    onOpen?.();
  };
  const clock = new Intl.DateTimeFormat(i18n.language, {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const date = new Intl.DateTimeFormat(i18n.language, { timeZone, day: 'numeric', month: 'short' });
  const dayOf = (n: Notice) => noticeDay(n.at, now, timeZone);
  const whenOf = (n: Notice) => {
    const day = dayOf(n);
    if (day === 'yesterday') return t('notices.days.yesterday');
    return (day === 'today' ? clock : date).format(new Date(n.at));
  };
  const letters = (items: readonly Notice[], isFresh: boolean) => (
    <ul className="divide-y">
      {items.map((n) => (
        <Letter
          key={n.id}
          notice={n}
          fresh={isFresh}
          when={whenOf(n)}
          back={back}
          onOpen={() => open(n)}
        />
      ))}
    </ul>
  );
  const lines = (items: readonly Notice[]) => (
    <ul>
      {items.map((n) => (
        <ScheduleLine
          key={n.id}
          notice={n}
          clock={clock.format(new Date(n.at))}
          back={back}
          onOpen={() => open(n)}
        />
      ))}
    </ul>
  );
  const today = schedule.filter((n) => dayOf(n) === 'today');
  const yesterday = schedule.filter((n) => dayOf(n) === 'yesterday');
  const shownToday = filter === 'all' ? today.slice(0, SCHEDULE_ROWS) : today;
  const seeAll = () => {
    setFilter('schedule');
    // Tombolnya hilang setelah ditekan; tanpa ini fokus keyboard ikut hilang.
    filters.current?.querySelector<HTMLInputElement>('input[value="schedule"]')?.focus();
  };
  const isEmpty = fresh.length + past.length + (filter === 'all' ? today : schedule).length === 0;

  return (
    <>
      <Summary fresh={all.fresh} empty={list.length === 0} />
      {list.length === 0 ? null : <Filters ref={filters} value={filter} onChange={setFilter} />}
      <div className="mt-6 flex flex-col gap-7">
        {fresh.length > 0 ? <Group title={t('notices.fresh')}>{letters(fresh, true)}</Group> : null}
        {shownToday.length > 0 ? (
          <Group
            title={t(filter === 'all' ? 'notices.scheduleToday' : 'notices.days.today')}
            action={
              filter === 'all' && schedule.length > shownToday.length ? (
                <Button variant="link" size="link" onClick={seeAll}>
                  {t('notices.seeAll')}
                </Button>
              ) : null
            }
          >
            {lines(shownToday)}
          </Group>
        ) : null}
        {filter === 'schedule' && yesterday.length > 0 ? (
          <Group title={t('notices.days.yesterday')}>{lines(yesterday)}</Group>
        ) : null}
        {past.length > 0 ? <Group title={t('notices.past')}>{letters(past, false)}</Group> : null}
        {isEmpty && list.length > 0 ? (
          <p className="text-sm text-muted-foreground">{t('notices.emptyFilter')}</p>
        ) : null}
      </div>
    </>
  );
}

function Summary({ fresh, empty }: { fresh: readonly Notice[]; empty: boolean }) {
  const { t } = useTranslation();
  const mention = noticeToMention(fresh);
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0 flex-[1_1_9rem] pb-1">
        <p
          role="status"
          className={cn(
            'mb-1 leading-tight font-semibold tracking-tight text-balance',
            mention ? 'text-[2rem]' : 'text-2xl',
          )}
        >
          {mention ? t('notices.newCount', { count: fresh.length }) : t('notices.noneNew')}
        </p>
        <p className="text-sm wrap-break-word text-muted-foreground">
          {mention
            ? t(mention.kind === 'money' ? 'notices.mentionMoney' : 'notices.mention', {
                title: mention.title,
              })
            : t(empty ? 'notices.emptyNote' : 'notices.allRead')}
        </p>
        {mention ? (
          <div className="mt-2">
            <MarkAllRead />
          </div>
        ) : null}
      </div>
      <Mailbox full={mention !== undefined} />
    </div>
  );
}

function Filters({
  ref,
  value,
  onChange,
}: {
  ref: Ref<HTMLFieldSetElement>;
  value: NoticeFilter;
  onChange: (value: NoticeFilter) => void;
}) {
  const { t } = useTranslation();
  const name = useId();
  return (
    <fieldset ref={ref} className="-mx-2.5 flex min-w-0 flex-wrap gap-1 max-[350px]:gap-0">
      <legend className="sr-only">{t('notices.filter')}</legend>
      {NOTICE_FILTERS.map((option) => (
        <label
          key={option}
          className={cn(
            'relative flex min-h-9 cursor-pointer items-center rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors before:absolute before:inset-x-0 before:-inset-y-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
            value === option
              ? 'bg-sky-soft text-sky'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option}
            checked={value === option}
            onChange={() => onChange(option)}
            className="sr-only"
          />
          {t(`notices.filters.${option}`)}
        </label>
      ))}
    </fieldset>
  );
}

function Group({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Section id={useId()} title={title} action={action} headerClassName="mb-0.5">
      {children}
    </Section>
  );
}

interface RowProps {
  notice: Notice;
  back: string;
  onOpen: () => void;
}

/** Yang perlu dibuka: perangko, jenisnya, judul, dan keterangannya. */
function Letter({
  notice,
  fresh,
  when,
  back,
  onOpen,
}: RowProps & { fresh: boolean; when: string }) {
  const { t } = useTranslation();
  const state: BackState = { back };
  return (
    <li className="relative flex gap-3.5 py-3.5">
      <Stamp kind={notice.kind} fresh={fresh} />
      <div className="min-w-0 flex-1">
        <p className="flex justify-between gap-3 text-sm text-muted-foreground">
          <span className={cn(fresh && 'font-medium text-sky')}>
            {t(`notices.kinds.${notice.kind}`)}
            {fresh ? <span className="sr-only">, {t('notices.unread')}</span> : null}
          </span>
          <time dateTime={notice.at} className="shrink-0 tabular-nums">
            {when}
          </time>
        </p>
        <Link
          to={notice.href}
          state={state}
          onClick={onOpen}
          className={cn(
            'block leading-snug wrap-break-word',
            fresh && 'font-semibold',
            ROW_LINK_CLASS,
          )}
        >
          {notice.title}
        </Link>
        <p className="mt-0.5 text-sm wrap-break-word text-muted-foreground">{notice.body}</p>
      </div>
    </li>
  );
}

/** Jadwal dan sholat yang sudah diingatkan: satu baris kecil, supaya tidak menenggelamkan tagihan. */
function ScheduleLine({ notice, clock, back, onOpen }: RowProps & { clock: string }) {
  const state: BackState = { back };
  return (
    <li className="relative flex gap-3.5 py-2">
      <time dateTime={notice.at} className="w-11 shrink-0 text-muted-foreground tabular-nums">
        {clock}
      </time>
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
        <Link
          to={notice.href}
          state={state}
          onClick={onOpen}
          className={cn('min-w-0 wrap-break-word', ROW_LINK_CLASS)}
        >
          {notice.title}
        </Link>
        {/* Sholat diingatkan tepat pada waktunya, jadi jam di kirinya sudah cukup. */}
        {notice.kind === 'schedule' ? (
          <p className="text-sm wrap-break-word text-muted-foreground">{notice.body}</p>
        ) : null}
      </div>
    </li>
  );
}

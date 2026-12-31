import {
  countUnread,
  filterNotices,
  isUnread,
  NOTICE_FILTERS,
  noticeDay,
  type Notice,
  type NoticeDay,
  type NoticeFilter,
  type NoticeKind,
} from '@lazy-breaker/core';
import { cn, EmptyState, ROW_LINK_CLASS, Skeleton } from '@lazy-breaker/ui';
import {
  Bell,
  CalendarDays,
  ChartColumn,
  ListTodo,
  MoonStar,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { markNoticeRead } from '@/app/data/notices';
import type { BackState } from '@/shared/use-back-to';
import { useNotices } from '../lib/use-notices';

const ICONS: Readonly<Record<NoticeKind, LucideIcon>> = {
  schedule: CalendarDays,
  prayer: MoonStar,
  money: Wallet,
  task: ListTodo,
  team: Users,
  advice: ChartColumn,
};
const DAYS: readonly NoticeDay[] = ['today', 'yesterday', 'earlier'];

/** Isi yang sama untuk halaman di HP dan panel di PC. */
export function NoticeList({ back, onOpen }: { back: string; onOpen?: () => void }) {
  const { t } = useTranslation();
  const { db } = useData();
  const notices = useNotices();
  const [filter, setFilter] = useState<NoticeFilter>('all');
  if (!notices) return <Skeleton className="h-72 w-full rounded-lg" />;
  const { list, read, now, timeZone } = notices;
  const shown = filterNotices(list, filter);
  const open = (notice: Notice) => {
    markNoticeRead(db, notice.id).catch((error: unknown) =>
      console.warn('Tanda dibaca gagal disimpan', error),
    );
    onOpen?.();
  };
  return (
    <>
      <Filters
        value={filter}
        onChange={setFilter}
        countOf={(option) => (option === 'all' ? 0 : countUnread(list, read, option))}
      />
      {shown.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={t(list.length === 0 ? 'notices.empty' : 'notices.emptyFilter')}
          {...(list.length === 0 ? { description: t('notices.emptyNote') } : {})}
        />
      ) : (
        DAYS.map((day) => (
          <DayGroup
            key={day}
            day={day}
            items={shown.filter((n) => noticeDay(n.at, now, timeZone) === day)}
            timeZone={timeZone}
            isNew={(n) => isUnread(n, read)}
            back={back}
            onOpen={open}
          />
        ))
      )}
    </>
  );
}

function Filters({
  value,
  onChange,
  countOf,
}: {
  value: NoticeFilter;
  onChange: (value: NoticeFilter) => void;
  countOf: (filter: NoticeFilter) => number;
}) {
  const { t } = useTranslation();
  const name = useId();
  return (
    <fieldset className="flex min-w-0 flex-wrap gap-2">
      <legend className="sr-only">{t('notices.filter')}</legend>
      {NOTICE_FILTERS.map((option) => {
        const count = countOf(option);
        return (
          <label
            key={option}
            className={cn(
              'relative flex min-h-9 cursor-pointer items-center gap-1 rounded-md border px-2.5 text-sm font-medium whitespace-nowrap transition-colors before:absolute before:inset-x-0 before:-inset-y-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              value === option
                ? 'border-sky-soft bg-sky-soft text-sky'
                : 'border-input bg-card hover:bg-secondary',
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
            {count > 0 ? (
              <span className="font-semibold text-sky tabular-nums">
                {count}
                <span className="sr-only"> {t('notices.unread')}</span>
              </span>
            ) : null}
          </label>
        );
      })}
    </fieldset>
  );
}

function DayGroup({
  day,
  items,
  timeZone,
  isNew,
  back,
  onOpen,
}: {
  day: NoticeDay;
  items: Notice[];
  timeZone: string;
  isNew: (notice: Notice) => boolean;
  back: string;
  onOpen: (notice: Notice) => void;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  if (items.length === 0) return null;
  // Lebih lama dari kemarin: jamnya tidak lagi membantu, tanggalnya yang dicari.
  const when = new Intl.DateTimeFormat(i18n.language, {
    timeZone,
    ...(day === 'earlier'
      ? { day: 'numeric', month: 'short' }
      : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  });
  const state: BackState = { back };
  return (
    <section aria-labelledby={id} className="mt-5">
      <h2 id={id} className="mb-2 text-sm font-medium text-muted-foreground">
        {t(`notices.days.${day}`)}
      </h2>
      <ul className="divide-y rounded-lg border bg-card">
        {items.map((notice) => {
          const Icon = ICONS[notice.kind];
          const fresh = isNew(notice);
          return (
            <li
              key={notice.id}
              className="relative flex gap-3.5 px-4 py-3 transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-secondary/50"
            >
              <span
                className={cn(
                  'grid size-10 shrink-0 place-items-center rounded-md',
                  fresh ? 'bg-sky-soft text-sky' : 'bg-secondary text-muted-foreground',
                )}
              >
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-3 text-sm text-muted-foreground">
                  <span className={cn(fresh && 'font-medium text-sky')}>
                    {t(`notices.kinds.${notice.kind}`)}
                    {fresh ? <span className="sr-only">, {t('notices.unread')}</span> : null}
                  </span>
                  <time dateTime={notice.at} className="shrink-0 tabular-nums">
                    {when.format(new Date(notice.at))}
                  </time>
                </p>
                <Link
                  to={notice.href}
                  state={state}
                  onClick={() => onOpen(notice)}
                  className={cn(
                    'block leading-snug wrap-break-word',
                    fresh ? 'font-semibold' : 'font-medium',
                    ROW_LINK_CLASS,
                  )}
                >
                  {notice.title}
                </Link>
                <p className="mt-0.5 text-sm wrap-break-word text-muted-foreground">
                  {notice.body}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

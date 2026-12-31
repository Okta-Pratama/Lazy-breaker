import { guardSettingsSchema, isWakeOnTime, localTimeOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, ListRow, Section, Skeleton } from '@lazy-breaker/ui';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import {
  computeAll,
  formatClock,
  formatDay,
  useNow,
  useScheduleContext,
  useScheduleRows,
} from '@/features/schedule';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { RoosterPicture } from '@/shared/pictures/RoosterPicture';
import { useWakeLogs } from '../lib/hooks';

const HOUR = 60 * 60_000;
/** Yang tampil setelah kegiatan pertama; selebihnya ada di Hari Ini. */
const AFTER = 3;

/**
 * Layar pagi (08 §7): kegiatan atau sholat pertama, tiga sesudahnya, lalu "Mulai hari". Dibuka
 * otomatis setelah alarm dimatikan; juga bisa dibuka di web.
 */
export function Component() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { db, session } = useData();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const logs = useWakeLogs();
  const now = useNow();
  const userId = session?.userId;
  const settingsRow = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  const locale = i18n.language;

  const coming = useMemo(() => {
    if (!rows || !ctx) return null;
    const range = {
      start: new Date(now.getTime() - 12 * HOUR),
      end: new Date(now.getTime() + 18 * HOUR),
    };
    const today = localTimeOf(now, ctx.timeZone).day;
    // Sholat yang waktunya masih berjalan ikut, walau adzannya sudah lewat.
    return computeAll(rows, ctx, range)
      .filter((o) => o.kind !== 'sleep' && !o.allDay && o.date === today)
      .filter((o) => (o.window?.end ?? o.end) > now)
      .sort((a, b) => a.start.getTime() - b.start.getTime());
  }, [rows, ctx, now]);

  const local = ctx ? localTimeOf(now, ctx.timeZone) : null;
  const title = t(
    local && local.minutes >= 11 * 60
      ? 'wakeup.morning.greeting.day'
      : 'wakeup.morning.greeting.morning',
  );
  if (!coming || !ctx || !local || !logs || settingsRow === undefined) {
    return (
      <div className={PAGE_CLASS}>
        <PageHeader picture={<RoosterPicture />} title={title} />
        <Skeleton className="mt-6 h-48 w-full rounded-xl" />
      </div>
    );
  }

  const clock = (at: Date) => formatClock(at, ctx.timeZone, locale);
  const until = (o: (typeof coming)[number]) =>
    o.kind === 'prayer' && o.window
      ? t('wakeup.morning.prayerUntil', { time: clock(o.window.end) })
      : null;
  // Alarm yang baru saja selesai (≤ 2 jam) → pesan bonus.
  const latest = logs.find(
    (l) => l.dismissed_at && now.getTime() - new Date(l.dismissed_at).getTime() <= 2 * HOUR,
  );
  const bonus = guardSettingsSchema.safeParse(settingsRow?.guard ?? {}).data?.bonus.wakeOnTime;
  const [first, ...rest] = coming;
  const after = rest.slice(0, AFTER);

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        picture={<RoosterPicture />}
        title={title}
        description={formatDay(local.day, locale)}
      />
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-4">
          <section aria-labelledby="morning-now">
            {first ? (
              <p className="text-sm text-muted-foreground">{t('wakeup.morning.first')}</p>
            ) : null}
            <h2
              id="morning-now"
              className="text-[1.375rem] leading-snug font-semibold tracking-tight wrap-break-word"
            >
              {first ? (
                <>
                  <span className="mr-3 text-sky tabular-nums">{clock(first.start)}</span>
                  {first.title}
                </>
              ) : (
                t('wakeup.morning.noSchedule')
              )}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground empty:hidden">
              {first ? until(first) : t('wakeup.morning.free')}
            </p>
            <Button size="lg" className="mt-5 max-sm:w-full" onClick={() => void navigate('/')}>
              {t('wakeup.morning.start')}
            </Button>
          </section>
          {latest && latest.dismissed_by !== 'cancelled' ? (
            <p role="status" className="text-sm text-muted-foreground">
              {isWakeOnTime(latest)
                ? t('wakeup.morning.onTime', { minutes: bonus ?? 5 })
                : t('wakeup.morning.late')}
            </p>
          ) : null}
        </div>
        {after.length > 0 ? (
          <Section id="morning-after" title={t('wakeup.morning.after')}>
            <ul className="divide-y border-t">
              {after.map((o) => (
                <ListRow
                  key={o.key}
                  lead={clock(o.start)}
                  title={<span className="wrap-break-word">{o.title}</span>}
                  note={until(o)}
                />
              ))}
            </ul>
          </Section>
        ) : null}
      </div>
    </div>
  );
}

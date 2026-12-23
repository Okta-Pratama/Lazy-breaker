import type { ReactNode } from 'react';
import { findPrayerGaps, sleepWarnings, type Occurrence } from '@lazy-breaker/core';
import { Button, Card, CardContent, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { BedDouble, CalendarDays, ChevronDown, MapPin, MoonStar, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import {
  canCheckIn,
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
} from '../lib/hooks';
import { currentLocalDay, dayRange, formatClock, formatDay, minutesUntil } from '../lib/time';
import { useCheckin } from '../lib/use-checkin';
import { OccurrenceItem } from './OccurrenceItem';
import { ReminderCard } from './ReminderCard';

const ASK_AFTER_MS = 2 * 60 * 60 * 1000;
const ASK_WINDOW_MS = 24 * 60 * 60 * 1000;

function Countdown({ from, to }: { from: Date; to: Date }) {
  const { t } = useTranslation();
  const minutes = minutesUntil(from, to);
  return (
    <>
      {minutes >= 60
        ? t('today.inHours', { hours: Math.floor(minutes / 60), minutes: minutes % 60 })
        : t('today.inMinutes', { count: Math.max(0, minutes) })}
    </>
  );
}

/** Pertanyaan sekali untuk event Wajib yang belum di-check-in 2 jam setelah selesai (03 §3.5). */
function AskAttendance({ occurrence }: { occurrence: Occurrence }) {
  const { t } = useTranslation();
  const { save } = useCheckin();
  const [failed, setFailed] = useState(false);
  const answer = (status: 'done' | 'missed') => {
    save(occurrence, status).catch((error: unknown) => {
      console.error('Check-in gagal', error);
      setFailed(true);
    });
  };
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 p-3">
      <p className="text-sm font-medium">
        {t('schedule.checkin.ask', { title: occurrence.title })}
      </p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => answer('done')}>
          {t('schedule.checkin.yes')}
        </Button>
        <Button size="sm" variant="outline" onClick={() => answer('missed')}>
          {t('schedule.checkin.no')}
        </Button>
      </div>
      {failed ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </li>
  );
}

/** Isi layar Hari Ini dari modul Jadwal (03 §3.1). */
/** `intro`: isi tambahan tepat di bawah tanggal (mis. panduan "Mulai di sini" untuk akun baru). */
export function TodaySchedule({ intro }: { intro?: ReactNode } = {}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const now = useNow();
  const [showPast, setShowPast] = useState(false);
  const locale = i18n.language;

  const data = useMemo(() => {
    if (!rows || !ctx) return null;
    const day = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = dayRange(day, ctx.timeZone, ctx.dayStart);
    // Melihat sampai besok supaya "berikutnya" & sholat berikutnya tetap ada di malam hari,
    // dan sejak kemarin untuk pertanyaan "tadi hadir?".
    const wide = {
      start: new Date(range.start.getTime() - ASK_WINDOW_MS),
      end: new Date(range.end.getTime() + ASK_WINDOW_MS),
    };
    const all = computeAll(rows, ctx, wide);
    const checkins = checkinIndex(rows.checkins);
    const todays = all.filter((o) => o.end > range.start && o.start < range.end);
    const busy = all.filter((o) => o.kind !== 'prayer');
    const current = busy.filter((o) => o.start <= now && o.end > now && !o.allDay);
    const next = busy.find((o) => o.start > now && !o.allDay);
    const nextPrayer = all.find((o) => o.kind === 'prayer' && o.start > now);
    const prayerGap = nextPrayer ? findPrayerGaps(nextPrayer, busy)[0] : undefined;
    // Tanpa celah hanya karena jam tidur (umumnya Subuh) bukan bentrok kegiatan.
    const prayerInSleep =
      nextPrayer !== undefined &&
      findPrayerGaps(
        nextPrayer,
        busy.filter((o) => o.kind !== 'sleep'),
      ).length > 0;
    const ask = busy.filter(
      (o) =>
        o.priority === 3 &&
        o.kind !== 'sleep' &&
        canCheckIn(o, ctx) &&
        !checkins.has(o.key) &&
        now.getTime() - o.end.getTime() >= ASK_AFTER_MS &&
        now.getTime() - o.end.getTime() <= ASK_WINDOW_MS,
    );
    const shortSleep = sleepWarnings(
      todays.filter((o) => o.kind === 'sleep'),
      ctx.settings.sleep.minHealthyMinutes,
    )[0];
    return {
      day,
      todays,
      checkins,
      current,
      next,
      nextPrayer,
      prayerGap,
      prayerInSleep,
      ask,
      shortSleep,
    };
  }, [rows, ctx, now]);

  if (!rows || !ctx || !data) {
    return (
      <div aria-busy="true" className="flex flex-col gap-3">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const hasSleepEvent = rows.events.some((e) => e.kind === 'sleep' && e.is_active);
  // Yang sudah lewat dilipat supaya yang berikutnya langsung terlihat (malam hari daftarnya panjang).
  const past = data.todays.filter((o) => o.end <= now && !o.allDay);
  const shown = showPast ? data.todays : data.todays.filter((o) => !past.includes(o));
  const open = past.filter((o) => canCheckIn(o, ctx) && !data.checkins.has(o.key)).length;
  const nowIndex = shown.findIndex((o) => o.start > now);

  return (
    <div className="flex flex-col gap-8">
      <p className="-mb-4 text-[15px] text-muted-foreground">
        {formatDay(data.day, locale)} · {formatClock(now, ctx.timeZone, locale)}
      </p>
      {intro}

      {rows.events.some((e) => e.is_active) ? <ReminderCard compact /> : null}

      {/* Kartu sorotan "sekarang" (sand + motif lingkaran): hal pertama yang dilihat (About #155). */}
      <Card tone="sand" motif="rings">
        <CardContent className="flex flex-col gap-3 p-6 text-[15px] sm:p-7">
          {data.current.length > 0 ? (
            data.current.map((o) => (
              <div key={o.key}>
                <p className="flex items-center gap-2 text-[13px] font-semibold text-sky">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-sky shadow-[0_0_0_4px_var(--sky-soft)]"
                  />
                  {t('today.now')}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-balance">{o.title}</p>
                <p className="mt-0.5 text-muted-foreground">
                  {t('today.nowUntil', { time: formatClock(o.end, ctx.timeZone, locale) })}
                </p>
              </div>
            ))
          ) : (
            <p className="text-lg font-semibold tracking-tight">{t('today.free')}</p>
          )}
          {data.next ? (
            <p>
              <span className="font-semibold">{t('today.next')}:</span> {data.next.title}{' '}
              {formatClock(data.next.start, ctx.timeZone, locale)} ·{' '}
              <Countdown from={now} to={data.next.start} />
            </p>
          ) : null}
          {data.nextPrayer ? (
            <p className="flex flex-wrap items-center gap-1">
              <MoonStar aria-hidden="true" className="size-4" strokeWidth={1.75} />
              <span className="font-semibold">{data.nextPrayer.title}</span>{' '}
              {formatClock(data.nextPrayer.start, ctx.timeZone, locale)} ·{' '}
              {data.prayerGap
                ? t('today.prayerGap', {
                    start: formatClock(data.prayerGap.start, ctx.timeZone, locale),
                    end: formatClock(data.prayerGap.end, ctx.timeZone, locale),
                  })
                : t(data.prayerInSleep ? 'today.prayerInSleep' : 'today.prayerNoGap')}
            </p>
          ) : !ctx.location ? (
            <p className="flex items-center gap-1 text-muted-foreground">
              <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
              <Link className="underline" to="/settings/schedule">
                {t('today.noLocation')}
              </Link>
            </p>
          ) : null}
        </CardContent>
      </Card>

      {data.ask.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label={t('today.askTitle')}>
          {data.ask.slice(0, 3).map((o) => (
            <AskAttendance key={o.key} occurrence={o} />
          ))}
        </ul>
      ) : null}

      {data.shortSleep ? (
        <p role="note" className="rounded-lg bg-sky-soft p-4 text-sm">
          {t('today.sleepShort', {
            hours:
              Math.round(
                ((ctx.settings.sleep.minHealthyMinutes - data.shortSleep.shortByMinutes) / 60) * 10,
              ) / 10,
            min: Math.round((ctx.settings.sleep.minHealthyMinutes / 60) * 10) / 10,
          })}
        </p>
      ) : null}

      {!hasSleepEvent && ctx.sleepDraft ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4 text-sm">
          <span className="flex items-center gap-2">
            <BedDouble aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t('today.sleepDraft', {
              sleep: ctx.sleepDraft.sleepTime,
              wake: ctx.sleepDraft.wakeTime,
            })}
          </span>
          <Button asChild size="sm">
            <Link to="/schedule/new?kind=sleep">{t('today.sleepDraftYes')}</Link>
          </Button>
        </div>
      ) : null}

      <section aria-labelledby="timeline-title">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="timeline-title" className="text-[17px] font-semibold tracking-tight">
            {t('today.timeline')}
          </h2>
          {/* Linimasa kosong sudah punya tombol "Buat jadwal pertama"; jangan dobel. */}
          {data.todays.length > 0 ? (
            <Button asChild variant="ghost" size="sm">
              <Link to="/schedule/new">
                <Plus aria-hidden="true" />
                {t('schedule.add')}
              </Link>
            </Button>
          ) : null}
        </div>
        {data.todays.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={t('today.emptyTitle')}
            description={t('today.emptyDescription')}
            action={{ label: t('today.action'), onClick: () => void navigate('/schedule/new') }}
          />
        ) : (
          <ul className="rounded-lg border bg-card px-2 sm:px-3">
            {past.length > 0 ? (
              <li className="border-b py-1 last:border-b-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between text-muted-foreground"
                  aria-expanded={showPast}
                  onClick={() => setShowPast((v) => !v)}
                >
                  <span>
                    {t('today.past', { count: past.length })}
                    {open > 0 ? ` · ${t('today.pastOpen', { count: open })}` : ''}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={showPast ? 'rotate-180' : undefined}
                    strokeWidth={1.75}
                  />
                </Button>
              </li>
            ) : null}
            {shown.map((o, i) => (
              <TimelineEntry key={o.key} showNowBefore={i === nowIndex}>
                <OccurrenceItem
                  occurrence={o}
                  checkin={data.checkins.get(o.key)}
                  now={now}
                  timeZone={ctx.timeZone}
                  showCheckin={canCheckIn(o, ctx)}
                  current={o.start <= now && o.end > now}
                />
              </TimelineEntry>
            ))}
            {nowIndex === -1 ? <NowLine /> : null}
          </ul>
        )}
      </section>
    </div>
  );
}

function NowLine() {
  const { t } = useTranslation();
  return (
    <li
      role="presentation"
      className="flex items-center gap-2 px-2 pt-2.5 text-xs font-semibold text-sky"
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-sky" />
      {t('today.nowLine')}
      <span className="h-px flex-1 bg-sky/40" />
    </li>
  );
}

function TimelineEntry({
  showNowBefore,
  children,
}: {
  showNowBefore: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      {showNowBefore ? <NowLine /> : null}
      {children}
    </>
  );
}

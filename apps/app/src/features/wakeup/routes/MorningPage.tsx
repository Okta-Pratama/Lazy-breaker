import { guardSettingsSchema, isWakeOnTime, localTimeOf } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@lazy-breaker/ui';
import { CalendarDays, ListChecks, MoonStar, Sun } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { computeAll, useNow, useScheduleContext, useScheduleRows } from '@/features/schedule';
import { PAGE_CLASS } from '@/shared/Page';
import { useWakeLogs } from '../lib/hooks';

const HOUR = 60 * 60_000;

function clock(at: Date, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(at);
}

/**
 * Layar pagi (08 §7): sapaan, sholat, 3 jadwal pertama, langkah pertama rutinitas, "Mulai hari".
 * Dibuka otomatis setelah alarm dimatikan; juga bisa dibuka di web.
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

  const data = useMemo(() => {
    if (!rows || !ctx) return null;
    const range = {
      start: new Date(now.getTime() - 12 * HOUR),
      end: new Date(now.getTime() + 18 * HOUR),
    };
    const all = computeAll(rows, ctx, range);
    const today = localTimeOf(now, ctx.timeZone).day;
    const prayers = all.filter((o) => o.kind === 'prayer');
    const currentPrayer = prayers.find(
      (o) => o.window && o.window.start <= now && o.window.end > now,
    );
    const nextPrayer = prayers.find((o) => o.start > now);
    const upcoming = all.filter(
      (o) =>
        o.kind !== 'prayer' && o.kind !== 'sleep' && !o.allDay && o.end > now && o.date === today,
    );
    const firstStep = upcoming.find((o) => o.kind === 'step');
    return { currentPrayer, nextPrayer, upcoming: upcoming.slice(0, 3), firstStep };
  }, [rows, ctx, now]);

  if (!data || !ctx || !logs || settingsRow === undefined) {
    return (
      <div className={PAGE_CLASS}>
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  // Log alarm yang baru saja selesai (≤ 2 jam) → pesan bonus.
  const latest = logs.find(
    (l) => l.dismissed_at && now.getTime() - new Date(l.dismissed_at).getTime() <= 2 * HOUR,
  );
  const bonusMinutes = guardSettingsSchema.safeParse(settingsRow?.guard ?? {}).data?.bonus
    .wakeOnTime;
  const morning = localTimeOf(now, ctx.timeZone).minutes < 11 * 60;
  const prayer = data.currentPrayer?.window
    ? t('wakeup.morning.prayerUntil', {
        prayer: data.currentPrayer.title,
        time: clock(data.currentPrayer.window.end, ctx.timeZone, locale),
      })
    : data.nextPrayer
      ? t('wakeup.morning.prayerNext', {
          prayer: data.nextPrayer.title,
          time: clock(data.nextPrayer.start, ctx.timeZone, locale),
        })
      : null;

  return (
    <div className={PAGE_CLASS}>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex items-center gap-3 lg:col-span-2">
          <Sun aria-hidden="true" className="size-8 text-amber-500" strokeWidth={1.75} />
          <h1 className="text-2xl font-bold tracking-tight">
            {t(morning ? 'wakeup.morning.greeting.morning' : 'wakeup.morning.greeting.day')}
          </h1>
        </div>
        {latest && latest.dismissed_by !== 'cancelled' ? (
          <p
            role="status"
            className="rounded-lg bg-accent p-3 text-sm text-accent-foreground lg:col-span-2"
          >
            {isWakeOnTime(latest)
              ? t('wakeup.morning.onTime', { minutes: bonusMinutes ?? 5 })
              : t('wakeup.morning.late')}
          </p>
        ) : null}

        {prayer ? (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <MoonStar aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">{t('wakeup.morning.prayerTitle')}</p>
                <p className="font-medium">{prayer}</p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <CalendarDays aria-hidden="true" className="size-5 text-muted-foreground" />
            <CardTitle className="text-base">{t('wakeup.morning.scheduleTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('wakeup.morning.noSchedule')}</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {data.upcoming.map((o) => (
                  <li key={o.key} className="flex items-baseline gap-3 text-sm">
                    <span className="w-12 shrink-0 tabular-nums text-muted-foreground">
                      {clock(o.start, ctx.timeZone, locale)}
                    </span>
                    <span className="font-medium">{o.title}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {data.firstStep ? (
          <Card>
            <CardContent className="flex items-center gap-3 p-4">
              <ListChecks aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">{t('wakeup.morning.routineTitle')}</p>
                <p className="font-medium">
                  {clock(data.firstStep.start, ctx.timeZone, locale)} · {data.firstStep.title}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <Button
          size="lg"
          className="lg:col-span-2 lg:justify-self-start"
          onClick={() => void navigate('/')}
        >
          {t('wakeup.morning.start')}
        </Button>
      </div>
    </div>
  );
}

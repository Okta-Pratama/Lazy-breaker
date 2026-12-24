import { dayRuler, groupSteps, placeNames, type RulerState } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Ruler } from '@/shared/Ruler';
import { formatClock } from '../lib/time';
import type { TodaySchedule } from '../lib/use-today';

const TICK: Record<RulerState, { height: number; className: string }> = {
  empty: { height: 8, className: 'bg-tick-off' },
  past: { height: 24, className: 'bg-tick-past' },
  next: { height: 24, className: 'bg-tick-next' },
  current: { height: 36, className: 'bg-tick' },
};

/** Selebar ini, garisnya bisa rapat per 15 menit dan nama kegiatan muat di bawahnya. */
const WIDE = 600;

function useWidth() {
  const [width, setWidth] = useState(0);
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/**
 * Isi hari ini sebagai garis ukur, dengan jarum di jam sekarang. Hanya untuk mata: kegiatannya
 * tertulis di panel dan di daftar "Berikutnya".
 */
export function DayRuler({ today }: { today: TodaySchedule }) {
  const { t, i18n } = useTranslation();
  const [ref, width] = useWidth();
  const { ctx, day, now } = today;
  const wide = width >= WIDE;
  // Sholat hanya sesaat, dan kegiatan sepanjang hari akan mengisi seluruh garis.
  const blocks = today.todays.filter((o) => o.kind !== 'prayer' && !o.allDay);
  const ruler = dayRuler({
    day,
    dayStart: ctx.dayStart.slice(0, 5),
    timeZone: ctx.timeZone,
    now,
    blocks,
    stepMinutes: wide ? 15 : 30,
    labelEveryHours: wide ? 2 : 4,
  });
  const last = ruler.ticks.length - 1;
  const items = groupSteps(blocks).map((item) => {
    const { key, title, start, end } =
      item.type === 'single' ? item.occurrence : { ...item, title: t('schedule.steps.title') };
    const current = start <= now && end > now;
    const sleep = item.type === 'single' && item.occurrence.kind === 'sleep';
    return { key, title, start, end, current, weight: current ? 2 : sleep ? 0 : 1 };
  });
  const names = wide
    ? placeNames(ruler, items, { width, minWidth: 72, maxWidth: 200, gap: 16 })
    : [];

  return (
    // Tingginya sudah disiapkan supaya isi di bawahnya tidak meloncat saat lebarnya baru diketahui.
    <div ref={ref} aria-hidden="true" className="min-h-[106px]">
      {width === 0 ? null : (
        <>
          <Ruler
            ticks={ruler.ticks.map((tick) => TICK[tick.state])}
            needle={ruler.now}
            needleLabel={formatClock(now, ctx.timeZone, i18n.language)}
            labels={ruler.ticks.flatMap(({ hour }, i) =>
              hour === null ? [] : [{ at: i / last, text: String(hour).padStart(2, '0') }],
            )}
          />
          {names.length > 0 ? (
            <div className="relative mt-1 h-[38px] text-sm leading-[1.4]">
              {names.map(({ key, left, width: room }) => {
                const item = items.find((x) => x.key === key);
                return (
                  <span
                    key={key}
                    className={cn(
                      'absolute top-0 line-clamp-2',
                      item?.current ? 'font-semibold' : 'text-muted-foreground',
                    )}
                    style={{ left, width: room }}
                  >
                    {item?.title}
                  </span>
                );
              })}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

import { formatMinutes } from '@/shared/format-minutes';
import type { HeatmapCell, RowOf, WeekDay } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import { activityColor } from '../lib/activity-color';
import { dateLabel, stackOrder, weekdayLabel } from '../lib/stats-format';

type ActivityType = RowOf<'activity_types'>;

const AXIS_TICK = { fill: 'var(--muted-foreground)', fontSize: 12 };

function TooltipBox({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      {children}
    </div>
  );
}

interface WeekChartProps {
  days: WeekDay[];
  types: ActivityType[];
  today: string;
}

/** Bar bertumpuk menit per jenis per hari (Senin–Minggu). */
export function WeekChart({ days, types, today }: WeekChartProps) {
  const { t, i18n } = useTranslation();
  const used = stackOrder(types).filter((type) => days.some((d) => (d.byType[type.id] ?? 0) > 0));
  const data = days.map((d) => ({
    day: d.day,
    label: weekdayLabel(d.day, i18n.language),
    ...Object.fromEntries(used.map((type) => [type.id, d.byType[type.id] ?? 0])),
  }));
  const nameOf = new Map(types.map((type) => [type.id, type.name]));

  const renderTooltip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload.length) return null;
    const rows = payload.filter((p) => Number(p.value) > 0);
    const total = rows.reduce((s, p) => s + Number(p.value), 0);
    return (
      <TooltipBox>
        <p className="font-medium">{String(label)}</p>
        {rows.map((p) => (
          <p key={String(p.dataKey)} className="flex items-center gap-2">
            <span
              className="size-2 rounded-full"
              style={{ background: p.color }}
              aria-hidden="true"
            />
            {nameOf.get(String(p.dataKey))}: {formatMinutes(Number(p.value), t)}
          </p>
        ))}
        <p className="mt-1 text-muted-foreground">
          {t('focus.log.dayTotal', { time: formatMinutes(total, t) })}
        </p>
      </TooltipBox>
    );
  };

  return (
    <div>
      <div className="h-56 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
            <XAxis
              dataKey="label"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
            />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={renderTooltip} cursor={{ fill: 'var(--secondary)', opacity: 0.5 }} />
            {used.map((type, i) => (
              <Bar
                key={type.id}
                dataKey={type.id}
                stackId="week"
                fill={activityColor(type.color)}
                stroke="var(--card)"
                strokeWidth={2}
                maxBarSize={36}
                radius={i === used.length - 1 ? [4, 4, 0, 0] : 0}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      {used.length > 0 ? (
        <ul
          className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs"
          aria-label={t('focus.stats.legend')}
        >
          {used.map((type) => (
            <li key={type.id} className="flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-sm"
                style={{ background: activityColor(type.color) }}
                aria-hidden="true"
              />
              {type.name}
            </li>
          ))}
        </ul>
      ) : null}
      <table className="sr-only">
        <caption>{t('focus.stats.dayTable')}</caption>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <th scope="row">
                {weekdayLabel(d.day, i18n.language, 'long')}
                {d.day === today ? ` (${t('focus.stats.todayTitle')})` : ''}
              </th>
              <td>{formatMinutes(d.minutes, t)}</td>
              <td>{d.met ? t('focus.stats.met') : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Distribusi menit produktif per jam lokal. Satu seri, warna utama. */
export function HourChart({ hourly }: { hourly: number[] }) {
  const { t } = useTranslation();
  const data = hourly.map((seconds, hour) => ({ hour, minutes: Math.round(seconds / 60) }));
  const peak = data.reduce(
    (best, d) => (d.minutes > best.minutes ? d : best),
    data[0] ?? { hour: 0, minutes: 0 },
  );

  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    const row = payload[0];
    if (!active || !row) return null;
    const hour = (row.payload as { hour: number }).hour;
    return (
      <TooltipBox>
        {t('focus.stats.hourTip', {
          hour: String(hour).padStart(2, '0'),
          count: Number(row.value),
        })}
      </TooltipBox>
    );
  };

  return (
    <div>
      <div className="h-40 w-full" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -16 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.6} />
            <XAxis
              dataKey="hour"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              interval={2}
              tickFormatter={(h: number) => String(h).padStart(2, '0')}
            />
            <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
            <Tooltip content={renderTooltip} cursor={{ fill: 'var(--secondary)', opacity: 0.5 }} />
            <Bar
              dataKey="minutes"
              fill="var(--primary)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-sm">
        {peak.minutes > 0
          ? t('focus.stats.peakHour', { hour: String(peak.hour).padStart(2, '0') })
          : t('focus.stats.noHourly')}
      </p>
    </div>
  );
}

const LEVEL_CLASS: Record<HeatmapCell['level'], string> = {
  0: 'bg-secondary',
  1: 'bg-primary/25',
  2: 'bg-primary/50',
  3: 'bg-primary/75',
  4: 'bg-primary',
};

/** Heatmap 12 minggu ala GitHub: kolom = minggu, baris = Senin–Minggu. */
export function Heatmap({ weeks }: { weeks: (HeatmapCell | null)[][] }) {
  const { t, i18n } = useTranslation();
  const firstWeek = weeks[0] ?? [];
  return (
    <div>
      <div className="flex gap-1 overflow-x-auto pb-1">
        <div
          className="flex flex-col gap-1 pr-1 text-[10px] leading-3 text-muted-foreground"
          aria-hidden="true"
        >
          {firstWeek.map((cell, d) => (
            <span key={d} className="h-3">
              {d % 2 === 0 && cell ? weekdayLabel(cell.day, i18n.language) : ''}
            </span>
          ))}
        </div>
        {weeks.map((week, w) => (
          <ul key={w} className="flex flex-col gap-1">
            {week.map((cell, d) =>
              cell ? (
                <li
                  key={cell.day}
                  title={t('focus.stats.heatCell', {
                    date: dateLabel(cell.day, i18n.language),
                    count: cell.minutes,
                  })}
                  aria-label={t('focus.stats.heatCell', {
                    date: dateLabel(cell.day, i18n.language),
                    count: cell.minutes,
                  })}
                  className={cn('size-3 rounded-[3px]', LEVEL_CLASS[cell.level])}
                />
              ) : (
                <li key={`empty-${String(d)}`} className="size-3" aria-hidden="true" />
              ),
            )}
          </ul>
        ))}
      </div>
      <div
        className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"
        aria-hidden="true"
      >
        {t('focus.stats.heatLess')}
        {([0, 1, 2, 3, 4] as const).map((level) => (
          <span key={level} className={cn('size-3 rounded-[3px]', LEVEL_CLASS[level])} />
        ))}
        {t('focus.stats.heatMore')}
      </div>
    </div>
  );
}

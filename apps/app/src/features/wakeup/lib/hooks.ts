import {
  listAlarms,
  nextAlarm,
  nextRing,
  PRAYER_ORDER,
  sleepBefore,
  switchAlarm,
  type AlarmListItem,
  type AlarmMute,
  type AlarmTimesContext,
  type RowOf,
  type SleepSpan,
  type WakeupSettings,
} from '@lazy-breaker/core';
import { useLiveRows, type LazyBreakerDb, type Repository } from '@lazy-breaker/db';
import { useCallback, useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useMeetingAlarms } from '@/app/data/meeting-alarms';
import {
  computeAll,
  useScheduleContext,
  useScheduleRows,
  type ScheduleContext,
} from '@/features/schedule';
import { useUndoableAction } from '@/shared/use-undoable';
import { notifyWakeChanged } from './events';
import { ringText, type RingContext } from './format';
import { parseWakeupSettings } from './sync';

const DAY = 24 * 60 * 60_000;

/** Alarm milik pengguna yang belum dihapus, urut menurut pembuatan. `undefined` = memuat. */
export function useWakeAlarms(): RowOf<'wake_alarms'>[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const rows = await db.rows('wake_alarms').toArray();
    return rows
      .filter((r) => r.user_id === userId && r.deleted_at === null)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, [db, userId]);
}

export function useWakeLogs(): RowOf<'wake_logs'>[] | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  return useLiveRows(async () => {
    if (!userId) return undefined;
    const rows = await db.rows('wake_logs').toArray();
    return rows
      .filter((r) => r.user_id === userId)
      .sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for));
  }, [db, userId]);
}

export function useWakeSettings(): WakeupSettings | undefined {
  const { db, session } = useData();
  const userId = session?.userId;
  const row = useLiveRows(
    async () => (userId ? ((await db.rows('user_settings').get(userId)) ?? null) : null),
    [db, userId],
  );
  return useMemo(() => (row === undefined ? undefined : parseWakeupSettings(row?.wakeup)), [row]);
}

let queue: Promise<unknown> = Promise.resolve();

/** Ubah sebagian `user_settings.wakeup`; diantrekan agar klik beruntun tidak saling menimpa. */
export function updateWakeSettings(
  db: LazyBreakerDb,
  repo: Repository<'user_settings'>,
  userId: string,
  patch: Partial<WakeupSettings>,
): Promise<void> {
  const run = queue.then(async () => {
    const row = await db.rows('user_settings').get(userId);
    if (!row) return;
    await repo.update(userId, { wakeup: { ...parseWakeupSettings(row.wakeup), ...patch } });
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Konteks jadwal dengan semua waktu sholat aktif: alarm Subuh tidak bergantung pengingat sholat. */
export function withAllPrayers(ctx: ScheduleContext): ScheduleContext {
  return {
    ...ctx,
    settings: {
      ...ctx.settings,
      prayer: { ...ctx.settings.prayer, enabled: true, enabledPrayers: [...PRAYER_ORDER] },
    },
  };
}

/** Alarm yang tertaut jadwal jarang (dua minggu sekali, bulanan) tetap terbaca; HP dikirimi 7 hari. */
const HORIZON_DAYS = 60;
const NEAR_DAYS = 8;

export interface Alarms {
  /** Alarm milikku dan alarm rapat tim, urut jam di hari itu. */
  items: AlarmListItem[];
  /** Yang paling cepat berbunyi. */
  next: AlarmListItem | null;
  /** Bunyi berikutnya sebuah alarm, termasuk yang belum disimpan. */
  ringOf: (alarm: RowOf<'wake_alarms'>) => Date | null;
  /** Bunyi pertama sesudah [at], mis. setelah bungkamnya selesai. */
  nextAfter: (at: Date) => Date | null;
  /** Tidur yang diakhiri alarm pada [at]; `null` tanpa jadwal tidur atau untuk alarm siang. */
  sleepOf: (at: Date) => SleepSpan | null;
  timeZone: string;
  hasLocation: boolean;
  /** Jadwal yang masih ada, menurut id. */
  events: ReadonlyMap<string, RowOf<'events'>>;
}

/** Semua yang bisa berbunyi beserta jamnya. `undefined` = memuat. */
export function useAlarms(now: Date): Alarms | undefined {
  const alarms = useWakeAlarms();
  const meetings = useMeetingAlarms();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  return useMemo(() => {
    if (!alarms || !meetings || !rows || !ctx) return undefined;
    const nearEnd = new Date(now.getTime() + NEAR_DAYS * DAY);
    const near = computeAll(rows, withAllPrayers(ctx), { start: now, end: nearEnd });
    // Setelah minggu ini cukup jadwal yang punya alarm: menghitung semuanya 60 hari terlalu berat.
    const timesFor = (
      list: readonly RowOf<'wake_alarms'>[],
      team: Readonly<Record<string, number>>,
    ): AlarmTimesContext => {
      const linked = new Set(list.flatMap((a) => a.linked_event_id ?? []));
      for (const e of rows.events) {
        // Langkah persiapan dihitung dari jadwal utamanya.
        if (linked.has(e.id) && e.anchor_event_id) linked.add(e.anchor_event_id);
      }
      const later = computeAll(
        {
          ...rows,
          events: rows.events.filter((e) => linked.has(e.id)),
          meetings: rows.meetings.filter((m) => team[m.meeting.id] !== undefined),
        },
        { ...ctx, location: null },
        { start: nearEnd, end: new Date(now.getTime() + (HORIZON_DAYS + 1) * DAY) },
      );
      return {
        now,
        horizonDays: HORIZON_DAYS,
        timeZone: ctx.timeZone,
        occurrences: [...near, ...later],
      };
    };
    const times = timesFor(alarms, meetings);
    const items = listAlarms(alarms, meetings, times);
    return {
      items,
      next: nextAlarm(items),
      ringOf: (alarm) => nextRing(alarm, timesFor([alarm], {})),
      nextAfter: (at) => nextAlarm(listAlarms(alarms, meetings, { ...times, now: at }))?.at ?? null,
      sleepOf: (at) => sleepBefore(at, near),
      timeZone: ctx.timeZone,
      hasLocation: ctx.location !== null,
      events: new Map(rows.events.map((e) => [e.id, e])),
    };
  }, [alarms, meetings, rows, ctx, now]);
}

/** Menyalakan atau mematikan alarm, dengan pesan kapan ia berbunyi dan "Urungkan". */
export function useSwitchAlarm(): (item: AlarmListItem, on: boolean, ctx: RingContext) => void {
  const repo = useRepository('wake_alarms');
  const undoable = useUndoableAction();
  return useCallback(
    ({ alarm, title, at }, on, ctx) => {
      if (!repo || !alarm) return;
      const message = !on
        ? ctx.t('wakeup.switchedOff', { name: title })
        : at
          ? ctx.t('wakeup.rings', { name: title, when: ringText(at, ctx) })
          : ctx.t('wakeup.switchedOn', { name: title });
      void undoable(message, ['wake_alarms'], async () => {
        await repo.update(alarm.id, switchAlarm(alarm, on, new Date(), ctx.timeZone));
        notifyWakeChanged();
      });
    },
    [repo, undoable],
  );
}

/** Bungkam semua alarm, atau `null` untuk membunyikannya lagi; HP langsung diberi tahu. */
export function useSetMute(): (mute: AlarmMute | null) => Promise<void> {
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const userId = session?.userId;
  return useCallback(
    async (alarmMute) => {
      if (!repo || !userId) return;
      await updateWakeSettings(db, repo, userId, { alarmMute });
      notifyWakeChanged();
    },
    [db, repo, userId],
  );
}

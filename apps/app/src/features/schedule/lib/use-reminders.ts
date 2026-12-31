import {
  addDays,
  planCardReminders,
  planFinanceReminders,
  planNotifications,
  type NotificationPlanItem,
  type Occurrence,
} from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import type { NotificationActionEvent, PlannedNotification } from '@lazy-breaker/platform';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { markNoticeRead, recordNotices } from '@/app/data/notices';
import { useBreakReminderStore } from '@/app/stores/break-reminder-store';
import { usePlatform } from '@/app/use-platform';
import { useFinanceRows, useFinanceSettings } from '@/features/finance';
import {
  checkinIndex,
  computeAll,
  useNow,
  useScheduleContext,
  useScheduleRows,
  type ScheduleContext,
  type ScheduleRows,
} from './hooks';
import {
  finalPlan,
  financeRoute,
  focusRoute,
  HORIZON_DAYS,
  meetingRoute,
  notificationTexts,
  paidRoute,
  readSnoozes,
  shownAgain,
  snoozedCopy,
  toNotice,
  toPlannedNotification,
  writeSnoozes,
  type ReminderExtra,
} from './reminders';
import { currentLocalDay, daysRange } from './time';
import { useCheckin } from './use-checkin';

/** Dipancarkan setelah izin berubah, supaya rencana langsung dipasang tanpa menunggu data berubah. */
export const REMINDERS_CHANGED = 'lb:reminders-changed';
const DEBOUNCE_MS = 1_500;
// Rencana disegarkan berkala agar horizon 14 hari dan hari ke-12 bergeser walau app terus terbuka.
const REFRESH_MS = 30 * 60_000;

/** Kejadian untuk kunci notifikasi (`<event|prayer:nama>:<tanggal>`), dicari di sekitar tanggalnya. */
function findOccurrence(
  rows: ScheduleRows,
  ctx: ScheduleContext,
  key: string,
): Occurrence | undefined {
  const date = key.split(':').at(-1);
  if (!date) return undefined;
  const range = daysRange(addDays(date, -1), 3, ctx.timeZone, ctx.dayStart);
  return computeAll(rows, ctx, range).find((o) => o.key === key);
}

/**
 * Menjaga rencana notifikasi tetap sesuai jadwal (03 §6): saat app dibuka, setelah sync atau
 * perubahan jadwal/pengaturan (data Dexie live), saat izin berubah, dan tiap 30 menit.
 * Juga menangani aksi notifikasi: Selesai / Lewati → check-in, Tunda → muncul lagi 5 menit.
 */
export function useReminderSync(): void {
  const { t, i18n } = useTranslation();
  const platform = usePlatform();
  const navigate = useNavigate();
  const { db } = useData();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  // Kartu bertenggat ikut diingatkan 1 jam sebelumnya (05 §2).
  const cards = useLiveRows(async () => db.rows('cards').toArray(), [db]);
  // Keuangan (12 §6): gajian, tagihan, pengingat malam.
  const financeSettings = useFinanceSettings();
  const finance = useFinanceRows();
  const breaks = useBreakReminderStore((s) => s.items);
  const tick = useNow(REFRESH_MS);
  const { save } = useCheckin();
  const [bump, setBump] = useState(0);
  const lastPlan = useRef<PlannedNotification[]>([]);
  const setupDone = useRef(false);

  useEffect(() => {
    const onChange = () => setBump((n) => n + 1);
    window.addEventListener(REMINDERS_CHANGED, onChange);
    return () => window.removeEventListener(REMINDERS_CHANGED, onChange);
  }, []);

  const sync = useCallback(async () => {
    if (!rows || !ctx || !cards) return;
    const now = new Date();
    const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);
    const range = daysRange(today, HORIZON_DAYS + 1, ctx.timeZone, ctx.dayStart);
    const doneKeys = new Set(checkinIndex(rows.checkins).keys());
    const planned = [
      ...planNotifications(computeAll(rows, ctx, range), {
        now,
        horizonDays: HORIZON_DAYS,
        doneKeys,
      }),
      ...planCardReminders(cards, { now, horizonDays: HORIZON_DAYS }),
      ...(financeSettings && finance
        ? planFinanceReminders({
            settings: financeSettings,
            pockets: finance.pockets,
            now,
            horizonDays: HORIZON_DAYS,
            timeZone: ctx.timeZone,
          })
        : []),
    ];
    const places = new Map(rows.events.map((e) => [e.id, e.location]));
    const boards = new Map(cards.map((c) => [`card:${c.id}`, c.board_id]));
    const extraOf = ({ occurrenceKey }: NotificationPlanItem): ReminderExtra => {
      const boardId = boards.get(occurrenceKey);
      return {
        place: places.get(occurrenceKey.split(':')[0] ?? '') ?? null,
        ...(boardId ? { boardId } : {}),
      };
    };
    // Sebelum memeriksa izin: halaman Pemberitahuan tetap terisi walau notifikasi HP dimatikan.
    await recordNotices(
      db,
      planned.flatMap(
        (item) => toNotice(item, t, i18n.language, ctx.timeZone, extraOf(item)) ?? [],
      ),
      now,
    );
    const notifications = platform.notifications;
    if ((await notifications.checkPermission()) !== 'granted') return;
    if (!setupDone.current) {
      await notifications.setup(notificationTexts(t));
      setupDone.current = true;
    }
    const items = planned.map((item) =>
      toPlannedNotification(item, t, i18n.language, ctx.timeZone, extraOf(item)),
    );
    const snoozes = readSnoozes(now).filter((s) => !doneKeys.has(s.data.key ?? ''));
    writeSnoozes(snoozes);
    const coming = breaks.filter((b) => Date.parse(b.at) > now.getTime());
    const plan = finalPlan([...items, ...coming], snoozes);
    lastPlan.current = plan;
    await notifications.replacePlan(plan);
  }, [db, rows, ctx, cards, financeSettings, finance, breaks, platform, t, i18n.language]);

  useEffect(() => {
    const timer = setTimeout(() => {
      sync().catch((error: unknown) => console.warn('Rencana pengingat gagal dipasang', error));
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [sync, tick, bump]);

  // Ref agar listener aksi tidak dipasang ulang setiap data berubah.
  const handlerRef = useRef<(e: NotificationActionEvent) => void>(() => undefined);
  // Aplikasi yang dibuka oleh tombolnya sendiri belum selesai memuat jadwal saat aksinya datang.
  const waiting = useRef<NotificationActionEvent | null>(null);
  const handleAction = (event: NotificationActionEvent) => {
    // Yang sudah dibuka dari layar HP tidak perlu dibaca lagi di halaman Pemberitahuan.
    markNoticeRead(db, String(event.id)).catch((error: unknown) =>
      console.warn('Tanda dibaca gagal disimpan', error),
    );
    // Notifikasi ruang tim ditangani SpaceNotifier.
    if (event.data.kind === 'space') return;
    const key = event.data.key;
    if (event.action === 'tap' || !key) {
      // Isinya buatan aplikasi sendiri, tetapi melewati sistem: hanya alamat di dalam aplikasi.
      const href = event.data.href?.startsWith('/') ? event.data.href : null;
      void navigate(href ?? financeRoute(key) ?? meetingRoute(key) ?? focusRoute(key) ?? '/');
      return;
    }
    // Tugas ditandai selesai oleh TaskReminderActions.
    if (event.action === 'finish') return;
    if (event.action === 'paid') {
      void navigate(paidRoute(event.data) ?? '/finance');
      return;
    }
    if (event.action === 'snooze') {
      const original =
        lastPlan.current.find((p) => p.id === event.id) ?? shownAgain(event, new Date());
      if (!original) return;
      writeSnoozes([...readSnoozes(new Date()), snoozedCopy(original, new Date())]);
      setBump((n) => n + 1);
      return;
    }
    if (!rows || !ctx) {
      waiting.current = event;
      return;
    }
    const occurrence = findOccurrence(rows, ctx, key);
    if (!occurrence) return;
    save(occurrence, event.action === 'done' ? 'done' : 'skipped').catch((error: unknown) =>
      console.error('Check-in dari notifikasi gagal', error),
    );
  };

  useEffect(() => {
    handlerRef.current = handleAction;
    const late = waiting.current;
    if (!late || !rows || !ctx) return;
    waiting.current = null;
    handleAction(late);
  });

  useEffect(
    () => platform.notifications.onAction((event) => handlerRef.current(event)),
    [platform],
  );
}

export type ReminderStatus =
  | { state: 'loading' }
  | { state: 'prompt' }
  | { state: 'denied' }
  | { state: 'granted'; exactAlarm: PermissionState };

/** Status izin notifikasi + alarm tepat waktu, diperbarui saat jendela kembali fokus. */
export function useReminderStatus() {
  const platform = usePlatform();
  const [status, setStatus] = useState<ReminderStatus>({ state: 'loading' });

  const refresh = useCallback(async () => {
    const permission = await platform.notifications.checkPermission();
    if (permission !== 'granted') {
      setStatus(permission === 'denied' ? { state: 'denied' } : { state: 'prompt' });
      return;
    }
    setStatus({ state: 'granted', exactAlarm: await platform.notifications.checkExactAlarm() });
  }, [platform]);

  useEffect(() => {
    const run = () => {
      refresh().catch(() => setStatus({ state: 'denied' }));
    };
    run();
    window.addEventListener('focus', run);
    return () => window.removeEventListener('focus', run);
  }, [refresh]);

  const request = useCallback(async () => {
    await platform.notifications.requestPermission();
    await refresh();
    window.dispatchEvent(new Event(REMINDERS_CHANGED));
  }, [platform, refresh]);

  const openExactAlarmSettings = useCallback(async () => {
    await platform.notifications.openExactAlarmSettings();
    await refresh();
  }, [platform, refresh]);

  return { status, request, openExactAlarmSettings, kind: platform.kind };
}

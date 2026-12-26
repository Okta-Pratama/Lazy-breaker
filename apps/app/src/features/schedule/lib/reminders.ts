import {
  KEEPALIVE_KEY,
  notificationId,
  type NotificationPlanItem,
  type PrayerName,
} from '@lazy-breaker/core';
import type { NotificationTexts, PlannedNotification } from '@lazy-breaker/platform';
import type { TFunction } from 'i18next';
import { formatClock } from './time';

/** Batas alarm sistem Android ±500 per aplikasi; sisakan ruang untuk modul lain (Wake Up, Guard). */
export const MAX_PLANNED = 200;
export const HORIZON_DAYS = 14;
export const SNOOZE_MINUTES = 5;
const SNOOZE_STORAGE = 'lb-reminder-snoozes';
const MINUTE = 60_000;

export function notificationTexts(t: TFunction): NotificationTexts {
  const channel = (id: 'jadwal' | 'sholat' | 'rangkaian' | 'coach') => ({
    name: t(`schedule.reminders.channels.${id}.name`),
    description: t(`schedule.reminders.channels.${id}.description`),
  });
  return {
    channels: {
      jadwal: channel('jadwal'),
      sholat: channel('sholat'),
      rangkaian: channel('rangkaian'),
      coach: channel('coach'),
      ruang: {
        name: t('spaces.notify.channelName'),
        description: t('spaces.notify.channelDescription'),
      },
    },
    actions: {
      done: t('schedule.reminders.actions.done'),
      snooze: t('schedule.reminders.actions.snooze', { count: SNOOZE_MINUTES }),
      skip: t('schedule.reminders.actions.skip'),
    },
  };
}

function prayerOf(key: string): PrayerName | null {
  const [source, name] = key.split(':');
  return source === 'prayer' ? ((name ?? null) as PrayerName | null) : null;
}

/** Merakit teks notifikasi dari rencana core (core hanya memberi data, 03 §6). */
export function toPlannedNotification(
  item: NotificationPlanItem,
  t: TFunction,
  locale: string,
  timeZone: string,
): PlannedNotification {
  const data = { key: item.occurrenceKey };
  if (item.kind === 'keepalive') {
    return {
      id: item.id,
      channel: item.channel,
      title: t('schedule.reminders.keepalive.title'),
      body: t('schedule.reminders.keepalive.body'),
      at: item.at,
      actions: [],
      data,
    };
  }
  if (item.kind === 'finance_payday' || item.kind === 'finance_evening') {
    const payday = item.kind === 'finance_payday';
    return {
      id: item.id,
      channel: item.channel,
      title: t(payday ? 'finance.reminders.paydayTitle' : 'finance.reminders.eveningTitle'),
      body: t(payday ? 'finance.reminders.paydayBody' : 'finance.reminders.eveningBody'),
      at: item.at,
      actions: [],
      data,
    };
  }
  if (item.kind === 'finance_bill') {
    return {
      id: item.id,
      channel: item.channel,
      title: item.title,
      body: t(
        item.offsetMinutes > 0 ? 'finance.reminders.billSoon' : 'finance.reminders.billToday',
      ),
      at: item.at,
      actions: [],
      data,
    };
  }
  const clock = formatClock(new Date(item.startsAt), timeZone, locale);
  const prayer = prayerOf(item.occurrenceKey);
  const title = prayer
    ? t('schedule.reminders.prayerTitle', { prayer: t(`schedule.prayers.${prayer}`) })
    : item.title;
  let body: string;
  if (item.kind === 'card') {
    body = t('schedule.reminders.cardDue', { clock });
  } else if (item.kind === 'step') {
    body = item.nextTitle
      ? t('schedule.reminders.stepNext', { count: item.durationMinutes, next: item.nextTitle })
      : t('schedule.reminders.stepLast', { count: item.durationMinutes });
  } else if (item.offsetMinutes > 0) {
    body = t('schedule.reminders.before', { count: item.offsetMinutes, clock });
  } else if (prayer) {
    body = t('schedule.reminders.prayerNow', { clock });
  } else {
    body = t('schedule.reminders.now', { count: item.durationMinutes, clock });
  }
  return {
    id: item.id,
    channel: item.channel,
    title,
    body,
    at: item.at,
    actions: item.actions,
    data,
  };
}

/** Salinan notifikasi yang ditunda 5 menit; id berbeda agar tidak tertimpa rencana biasa. */
export function snoozedCopy(item: PlannedNotification, now: Date): PlannedNotification {
  const at = new Date(now.getTime() + SNOOZE_MINUTES * MINUTE);
  return {
    ...item,
    id: notificationId(`${item.data.key ?? item.id}:snooze`, Math.floor(at.getTime() / MINUTE)),
    at: at.toISOString(),
  };
}

function isPlanned(value: unknown): value is PlannedNotification {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'number' &&
    typeof v.title === 'string' &&
    typeof v.body === 'string' &&
    typeof v.at === 'string' &&
    typeof v.channel === 'string' &&
    Array.isArray(v.actions) &&
    typeof v.data === 'object'
  );
}

/** Tundaan yang belum jatuh tempo, dari localStorage (ikut dijadwalkan ulang bersama rencana). */
export function readSnoozes(now: Date): PlannedNotification[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(SNOOZE_STORAGE) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter(isPlanned).filter((s) => Date.parse(s.at) > now.getTime())
      : [];
  } catch {
    // localStorage bisa melempar (mode privat); tundaan tidak penting untuk disimpan.
    return [];
  }
}

export function writeSnoozes(items: readonly PlannedNotification[]): void {
  try {
    localStorage.setItem(SNOOZE_STORAGE, JSON.stringify(items));
  } catch {
    // Lihat readSnoozes.
  }
}

/** Gabungkan rencana + tundaan, urut waktu, dipotong ke batas alarm (keepalive selalu ikut). */
export function finalPlan(
  items: readonly PlannedNotification[],
  snoozes: readonly PlannedNotification[],
): PlannedNotification[] {
  const keepalive = items.filter((i) => i.data.key === KEEPALIVE_KEY);
  const rest = [...items.filter((i) => i.data.key !== KEEPALIVE_KEY), ...snoozes].sort((a, b) =>
    a.at.localeCompare(b.at),
  );
  return [...rest.slice(0, MAX_PLANNED - keepalive.length), ...keepalive];
}

/** Notifikasi rapat membuka halaman rapatnya (`meeting:<id>:<tanggal>`). */
export function meetingRoute(key: string | undefined): string | null {
  const [source, id, date] = key?.split(':') ?? [];
  return source === 'meeting' && id && date ? `/schedule/meeting/${id}?date=${date}` : null;
}

/** Pengingat istirahat membuka timernya. */
export function focusRoute(key: string | undefined): string | null {
  return key?.startsWith('focus:') ? '/focus?view=log' : null;
}

/** Notifikasi Keuangan membuka layarnya sendiri; pengingat malam langsung ke catat pengeluaran. */
export function financeRoute(key: string | undefined): string | null {
  if (!key?.startsWith('finance:')) return null;
  return key.startsWith('finance:evening:') ? '/finance/expense/new' : '/finance';
}

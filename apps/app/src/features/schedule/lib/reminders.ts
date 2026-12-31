import {
  KEEPALIVE_KEY,
  notificationId,
  toLocalDay,
  type Notice,
  type NoticeKind,
  type NotificationPlanItem,
  type PrayerName,
} from '@lazy-breaker/core';
import type {
  NotificationActionEvent,
  NotificationTexts,
  PlannedNotification,
} from '@lazy-breaker/platform';
import type { TFunction } from 'i18next';
import { formatDay, formatRupiah } from '@/features/finance';
import { formatClock } from './time';

/** Batas alarm sistem Android ±500 per aplikasi; sisakan ruang untuk modul lain (Wake Up, Guard). */
export const MAX_PLANNED = 200;
export const HORIZON_DAYS = 14;
export const SNOOZE_MINUTES = 5;
const SNOOZE_STORAGE = 'lb-reminder-snoozes';
const MINUTE = 60_000;

export function notificationTexts(t: TFunction): NotificationTexts {
  const channel = (id: 'jadwal' | 'sholat' | 'rangkaian' | 'uang' | 'tugas' | 'coach') => ({
    name: t(`schedule.reminders.channels.${id}.name`),
    description: t(`schedule.reminders.channels.${id}.description`),
  });
  return {
    channels: {
      jadwal: channel('jadwal'),
      sholat: channel('sholat'),
      rangkaian: channel('rangkaian'),
      uang: channel('uang'),
      tugas: channel('tugas'),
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
      finish: t('schedule.reminders.actions.finish'),
      paid: t('schedule.reminders.actions.paid'),
    },
  };
}

function prayerOf(key: string): PrayerName | null {
  const [source, name] = key.split(':');
  return source === 'prayer' ? ((name ?? null) as PrayerName | null) : null;
}

/** Yang tidak ada di rencana core, tetapi diketahui pemanggilnya. */
export interface ReminderExtra {
  /** Lokasi jadwalnya. */
  place?: string | null;
  /** Papan tempat tugasnya. */
  boardId?: string;
}

/** Pos sering dinamai "Bayar listrik"; tanpa ini judulnya jadi "Bayar Bayar listrik". */
const billName = (name: string) => name.replace(/^(bayar|pay)\s+/i, '');

const cardHref = (key: string, boardId: string) =>
  `/focus/boards/${boardId}?card=${key.slice('card:'.length)}`;

/** Merakit teks notifikasi dari rencana core (core hanya memberi data, 03 §6). */
export function toPlannedNotification(
  item: NotificationPlanItem,
  t: TFunction,
  locale: string,
  timeZone: string,
  { boardId }: ReminderExtra = {},
): PlannedNotification {
  const named = (kind: NoticeKind, title: string) =>
    t('notices.named', { kind: t(`notices.kinds.${kind}`), title });
  const make = (
    title: string,
    body: string,
    rest: Partial<PlannedNotification> = {},
  ): PlannedNotification => ({
    id: item.id,
    channel: item.channel,
    title,
    body,
    at: item.at,
    actions: item.actions,
    data: { key: item.occurrenceKey },
    ...rest,
  });
  const startsAt = new Date(item.startsAt);
  const clock = formatClock(startsAt, timeZone, locale);

  switch (item.kind) {
    case 'keepalive':
      return make(t('schedule.reminders.keepalive.title'), t('schedule.reminders.keepalive.body'));
    case 'finance_payday':
      return make(named('money', t('finance.reminders.payday')), t('finance.reminders.paydayBody'));
    case 'finance_evening':
      return make(
        named('money', t('finance.reminders.evening')),
        t('finance.reminders.eveningBody'),
      );
    case 'finance_bill':
      return make(
        named(
          'money',
          t(item.offsetMinutes > 0 ? 'finance.reminders.billSoon' : 'finance.reminders.billToday', {
            name: billName(item.title),
          }),
        ),
        billBody(item, t, locale, timeZone),
        {
          data: {
            key: item.occurrenceKey,
            ...(item.amount === undefined ? {} : { amount: String(item.amount) }),
          },
        },
      );
    case 'card':
      return make(named('task', item.title), t('schedule.reminders.cardDue', { clock }), {
        data: {
          key: item.occurrenceKey,
          ...(boardId ? { href: cardHref(item.occurrenceKey, boardId) } : {}),
        },
      });
    case 'step':
      return make(
        named('schedule', item.title),
        item.nextTitle
          ? t('schedule.reminders.stepNext', { count: item.durationMinutes, next: item.nextTitle })
          : t('schedule.reminders.stepLast', { count: item.durationMinutes }),
      );
  }
  const prayer = prayerOf(item.occurrenceKey);
  const title = prayer
    ? named('prayer', t(`schedule.prayers.${prayer}`))
    : named('schedule', item.title);
  if (item.offsetMinutes > 0) {
    return make(title, t('schedule.reminders.before', { count: item.offsetMinutes, clock }));
  }
  return make(
    title,
    prayer
      ? t('schedule.reminders.prayerNow', { clock })
      : t('schedule.reminders.now', { count: item.durationMinutes, clock }),
  );
}

function billBody(
  item: NotificationPlanItem,
  t: TFunction,
  locale: string,
  timeZone: string,
): string {
  const date = formatDay(toLocalDay(new Date(item.startsAt), timeZone), locale);
  return item.amount === undefined
    ? t('finance.reminders.billDue', { date })
    : t('finance.reminders.billDueAmount', { date, amount: formatRupiah(item.amount) });
}

/**
 * Pengingat yang sama untuk halaman Pemberitahuan. Dibaca belakangan, jadi menyebut jam dan tanggal,
 * bukan "15 menit lagi" atau "besok". `null` = ajakan membuka aplikasi, tidak perlu dibaca ulang.
 */
export function toNotice(
  item: NotificationPlanItem,
  t: TFunction,
  locale: string,
  timeZone: string,
  { place, boardId }: ReminderExtra = {},
): Notice | null {
  const key = item.occurrenceKey;
  const make = (kind: NoticeKind, title: string, body: string, href: string): Notice => ({
    id: String(item.id),
    key,
    kind,
    title,
    body,
    at: item.at,
    href,
  });
  const startsAt = new Date(item.startsAt);
  const clock = formatClock(startsAt, timeZone, locale);
  const finance = financeRoute(key) ?? '/finance';

  switch (item.kind) {
    case 'keepalive':
      return null;
    case 'finance_payday':
      return make(
        'money',
        t('finance.settings.paydayReminder'),
        t('finance.reminders.paydayBody'),
        finance,
      );
    case 'finance_evening':
      return make(
        'money',
        t('finance.reminders.eveningNotice'),
        t('finance.reminders.eveningBody'),
        finance,
      );
    case 'finance_bill':
      return make(
        'money',
        t('finance.reminders.bill', { name: billName(item.title) }),
        billBody(item, t, locale, timeZone),
        finance,
      );
    case 'card':
      return make(
        'task',
        item.title,
        t('schedule.reminders.notice.due', {
          date: formatDay(toLocalDay(startsAt, timeZone), locale),
          clock,
        }),
        boardId ? cardHref(key, boardId) : '/focus?view=boards',
      );
    case 'prayer': {
      const prayer = prayerOf(key);
      return make(
        'prayer',
        t('schedule.reminders.notice.prayerTitle', {
          prayer: prayer ? t(`schedule.prayers.${prayer}`) : item.title,
        }),
        t('schedule.reminders.notice.prayer', { clock }),
        '/focus',
      );
    }
  }
  const [eventId, date] = key.split(':');
  return make(
    'schedule',
    item.title,
    item.nextTitle
      ? t('schedule.reminders.notice.next', { clock, next: item.nextTitle })
      : place
        ? t('schedule.reminders.notice.startAt', { clock, place })
        : t('schedule.reminders.notice.start', { clock }),
    meetingRoute(key) ?? `/schedule/${eventId ?? ''}?date=${date ?? ''}`,
  );
}

/**
 * Yang baru saja tampil, dirakit lagi dari isinya sendiri: begitu berbunyi ia sudah keluar dari
 * rencana, dan bila aplikasinya baru dibuka oleh tombolnya, rencananya belum ada sama sekali.
 */
export function shownAgain(event: NotificationActionEvent, now: Date): PlannedNotification | null {
  return event.shown
    ? {
        id: event.id,
        channel: event.data.key?.startsWith('prayer:') ? 'sholat' : 'jadwal',
        ...event.shown,
        at: now.toISOString(),
        actions: ['done', 'snooze', 'skip'],
        data: event.data,
      }
    : null;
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

/** "Catat sudah dibayar": formulir uang keluar dengan pos dan nominalnya, tinggal disimpan. */
export function paidRoute(data: Readonly<Record<string, string>>): string | null {
  const [source, kind, pocket] = data.key?.split(':') ?? [];
  if (source !== 'finance' || kind !== 'bill' || !pocket) return null;
  const query = new URLSearchParams({ pocket, ...(data.amount ? { amount: data.amount } : {}) });
  return `/finance/expense/new?${query.toString()}`;
}

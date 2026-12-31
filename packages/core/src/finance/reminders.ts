/**
 * Pengingat Keuangan untuk perencana notifikasi yang sudah ada (12 §6): tanggal gajian, tagihan
 * (pos dengan `due_day`, H-1 dan hari-H pukul 09:00), dan pengingat malam "Sudah catat
 * pengeluaran hari ini?". Core hanya memberi data; teks dirakit aplikasi (03 §6).
 */
import { notificationId, type NotificationPlanItem } from '../schedule/notifications';
import type { FinancePocketRow, FinanceSettings } from '../schemas';
import { addDays, toLocalDay, zonedDateTimeToInstant } from '../time';
import { paydayIn } from './period';

const MORNING = '09:00';
const DAY_MINUTES = 24 * 60;

type ReminderPocket = Pick<
  FinancePocketRow,
  'id' | 'name' | 'due_day' | 'rule' | 'rule_value' | 'is_archived' | 'deleted_at'
>;

export function planFinanceReminders(input: {
  settings: FinanceSettings;
  pockets: readonly ReminderPocket[];
  now: Date;
  horizonDays: number;
  timeZone: string;
}): NotificationPlanItem[] {
  const { settings, now, timeZone } = input;
  if (!settings.enabled) return [];
  const from = now.getTime();
  const until = from + input.horizonDays * DAY_MINUTES * 60_000;
  const today = toLocalDay(now, timeZone);
  const items: NotificationPlanItem[] = [];

  const push = (
    kind: NotificationPlanItem['kind'],
    key: string,
    day: string,
    clock: string,
    title: string,
    offsetMinutes: number,
    amount?: number,
  ) => {
    const at = zonedDateTimeToInstant(day, clock, timeZone);
    if (at.getTime() <= from || at.getTime() > until) return;
    const iso = at.toISOString();
    items.push({
      id: notificationId(key, offsetMinutes),
      occurrenceKey: key,
      kind,
      channel: 'uang',
      title,
      offsetMinutes,
      at: iso,
      startsAt: offsetMinutes > 0 ? addDayIso(iso) : iso,
      durationMinutes: 0,
      ...(amount === undefined ? {} : { amount }),
      actions: kind === 'finance_bill' ? ['paid'] : [],
    });
  };

  // Bulan ini dan dua bulan berikutnya cukup untuk cakrawala ≤ 31 hari.
  const [y, m] = today.split('-').map(Number) as [number, number];
  const months = [0, 1, 2].map((d) => {
    const index = y * 12 + (m - 1) + d;
    return [Math.floor(index / 12), (index % 12) + 1] as const;
  });

  if (settings.paydayReminder && settings.incomeType === 'fixed') {
    for (const [year, month] of months) {
      const day = paydayIn(year, month, settings.payday);
      push('finance_payday', `finance:payday:${day}`, day, MORNING, '', 0);
    }
  }

  if (settings.billReminders) {
    for (const pocket of input.pockets) {
      if (pocket.due_day === null || pocket.is_archived || pocket.deleted_at !== null) continue;
      // Persen dan sisa bergantung pada uang masuk, jadi hanya jumlah tetap yang pasti nominalnya.
      const amount =
        pocket.rule === 'fixed' && pocket.rule_value > 0 ? pocket.rule_value : undefined;
      for (const [year, month] of months) {
        const due = paydayIn(year, month, pocket.due_day);
        const key = `finance:bill:${pocket.id}:${due}`;
        push('finance_bill', key, addDays(due, -1), MORNING, pocket.name, DAY_MINUTES, amount);
        push('finance_bill', key, due, MORNING, pocket.name, 0, amount);
      }
    }
  }

  if (settings.eveningReminder.enabled) {
    for (let d = 0; d <= input.horizonDays; d += 1) {
      const day = addDays(today, d);
      push('finance_evening', `finance:evening:${day}`, day, settings.eveningReminder.time, '', 0);
    }
  }

  return items.sort((a, b) => a.at.localeCompare(b.at));
}

function addDayIso(iso: string): string {
  return new Date(Date.parse(iso) + DAY_MINUTES * 60_000).toISOString();
}

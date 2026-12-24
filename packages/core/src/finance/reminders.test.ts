import { describe, expect, it } from 'vitest';
import { financeSettingsSchema } from '../schemas';
import { planFinanceReminders } from './reminders';

const TZ = 'Asia/Jakarta';
const settings = financeSettingsSchema.parse({
  enabled: true,
  payday: 25,
  eveningReminder: { enabled: true },
});
const pockets = [
  { id: 'cicilan', name: 'Cicilan motor', due_day: 5, is_archived: false, deleted_at: null },
  { id: 'tanpa', name: 'Makan', due_day: null, is_archived: false, deleted_at: null },
  { id: 'arsip', name: 'Lama', due_day: 6, is_archived: true, deleted_at: null },
];
// 14 Des 2026 10:00 WIB
const now = new Date('2026-12-14T03:00:00Z');

describe('planFinanceReminders (12 §6)', () => {
  const items = planFinanceReminders({ settings, pockets, now, horizonDays: 14, timeZone: TZ });
  const keys = items.map((i) => `${i.kind}@${i.at}`);

  it('gajian pukul 09:00 pada tanggal gajian', () => {
    expect(keys).toContain('finance_payday@2026-12-25T02:00:00.000Z');
  });

  it('tagihan: H-1 dan hari-H pukul 09:00, hanya pos aktif ber-tanggal', () => {
    const bills = items.filter((i) => i.kind === 'finance_bill');
    expect(bills.map((b) => [b.title, b.offsetMinutes, b.at])).toEqual([]);
    const later = planFinanceReminders({
      settings,
      pockets,
      now: new Date('2026-12-30T03:00:00Z'),
      horizonDays: 14,
      timeZone: TZ,
    }).filter((i) => i.kind === 'finance_bill');
    expect(later.map((b) => [b.title, b.offsetMinutes, b.at])).toEqual([
      ['Cicilan motor', 1440, '2027-01-04T02:00:00.000Z'],
      ['Cicilan motor', 0, '2027-01-05T02:00:00.000Z'],
    ]);
  });

  it('pengingat malam tiap hari pada jam pilihan, mulai yang belum lewat', () => {
    const evening = items.filter((i) => i.kind === 'finance_evening');
    expect(evening).toHaveLength(14);
    expect(evening[0]?.at).toBe('2026-12-14T14:00:00.000Z');
  });

  it('penghasilan tidak tetap: tidak ada pengingat gajian, tagihan tetap ada', () => {
    const irregular = planFinanceReminders({
      settings: { ...settings, incomeType: 'irregular' },
      pockets,
      now: new Date('2026-12-24T01:00:00Z'),
      horizonDays: 14,
      timeZone: TZ,
    });
    expect(irregular.some((i) => i.kind === 'finance_payday')).toBe(false);
    expect(irregular.some((i) => i.kind === 'finance_bill')).toBe(true);
  });

  it('id unik dan kunci kejadian berawalan finance:', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    expect(items.every((i) => i.occurrenceKey.startsWith('finance:'))).toBe(true);
  });

  it('nonaktif: Keuangan belum diatur, atau tiap jenis dimatikan', () => {
    expect(
      planFinanceReminders({
        settings: { ...settings, enabled: false },
        pockets,
        now,
        horizonDays: 14,
        timeZone: TZ,
      }),
    ).toEqual([]);
    const off = planFinanceReminders({
      settings: {
        ...settings,
        paydayReminder: false,
        billReminders: false,
        eveningReminder: { enabled: false, time: '21:00' },
      },
      pockets,
      now: new Date('2026-12-30T03:00:00Z'),
      horizonDays: 14,
      timeZone: TZ,
    });
    expect(off).toEqual([]);
  });
});

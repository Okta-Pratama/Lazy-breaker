import {
  allocate,
  deterministicId,
  diffRollovers,
  irregularShares,
  periodAllocated,
  periodOf,
  salaryPeriodStart,
  type AllocPocket,
  type AllocationResult,
  type FinanceIncomeRow,
  type FinancePocketRow,
  type FinanceTransferRow,
  type RolloverRow,
} from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';
import { isActivePocket } from './use-finance';

export function toAllocPockets(pockets: readonly FinancePocketRow[]): AllocPocket[] {
  const active = pockets.filter(isActivePocket);
  const ids = new Set(active.map((p) => p.id));
  return (
    active
      // Anak dari induk nonaktif tidak ikut dibagi (induknya tidak menerima jatah).
      .filter((p) => p.parent_id === null || ids.has(p.parent_id))
      .map((p) => ({
        id: p.id,
        parentId: p.parent_id,
        rule: p.rule,
        value: p.rule === 'remainder' ? 0 : p.rule_value,
        priority: p.priority,
      }))
  );
}

/**
 * Pratinjau pembagian sebuah pemasukan. Gaji pengganti (gaji periode yang sama dicatat ulang)
 * tidak dihitung sebagai "sudah teralokasi", supaya mengubah nominal gaji tidak melewati cicilan.
 */
export function previewIncome(input: {
  amount: number;
  receivedOn: string;
  kind: FinanceIncomeRow['kind'];
  payday: number;
  pockets: readonly FinancePocketRow[];
  incomes: readonly FinanceIncomeRow[];
  /** Paksa periode tertentu (mis. "Gaji periode ini sudah masuk?"). */
  periodStart?: string;
}): AllocationResult & { periodStart: string } {
  const periodStart =
    input.periodStart ??
    (input.kind === 'salary'
      ? salaryPeriodStart(input.receivedOn, input.payday)
      : periodOf(input.receivedOn, input.payday).start);
  const others = input.incomes.filter((i) => !(input.kind === 'salary' && i.kind === 'salary'));
  const result = allocate(input.amount, toAllocPockets(input.pockets), {
    alreadyAllocated: periodAllocated(others, periodStart),
  });
  return { ...result, periodStart };
}

export async function recordIncome(
  repo: Repository<'finance_incomes'>,
  input: Parameters<typeof previewIncome>[0] & { note: string | null },
): Promise<FinanceIncomeRow> {
  const preview = previewIncome(input);
  // Gaji pengganti menimpa baris gaji yang sudah ada di periode itu (lewat id-nya), termasuk baris
  // lama yang id-nya dibuat dengan tanggal gajian sebelumnya.
  const existing =
    input.kind === 'salary' ? existingSalary(input.incomes, preview.periodStart) : undefined;
  if (existing) {
    return repo.update(existing.id, {
      amount: input.amount,
      received_on: input.receivedOn,
      note: input.note,
      allocation: preview.allocation,
    });
  }
  return repo.create({
    amount: input.amount,
    received_on: input.receivedOn,
    period_start: preview.periodStart,
    kind: input.kind,
    note: input.note,
    allocation: preview.allocation,
  });
}

/** Gaji yang sudah tercatat untuk periode itu (`incomes` sudah diselaraskan ke tanggal gajian). */
export function existingSalary(
  incomes: readonly FinanceIncomeRow[],
  periodStart: string,
): FinanceIncomeRow | undefined {
  return incomes.find(
    (i) => i.deleted_at === null && i.kind === 'salary' && i.period_start === periodStart,
  );
}

/** Tulis penutupan periode yang berubah; hapus yang sudah tidak berlaku (12 §4). */
export async function syncRollovers(
  repo: Repository<'finance_transfers'>,
  desired: readonly RolloverRow[],
  existing: readonly FinanceTransferRow[],
): Promise<number> {
  const { upsert, remove } = diffRollovers(desired, existing);
  for (const row of upsert) await repo.create(row);
  for (const row of remove) await repo.softDelete(row.id);
  return upsert.length + remove.length;
}

/** Templat awal (12 §2, demo): Kebutuhan › Makan, Transport, Tagihan; Tabungan; Keinginan; Sedekah. */
export interface PocketTemplate {
  key: string;
  parent?: string;
  rule: FinancePocketRow['rule'];
  value: number;
  isDaily?: boolean;
}

export const STARTER_POCKETS: readonly PocketTemplate[] = [
  { key: 'needs', rule: 'percent', value: 5000 },
  { key: 'food', parent: 'needs', rule: 'percent', value: 6000, isDaily: true },
  { key: 'transport', parent: 'needs', rule: 'percent', value: 2000, isDaily: true },
  { key: 'bills', parent: 'needs', rule: 'remainder', value: 0 },
  { key: 'savings', rule: 'percent', value: 2000 },
  { key: 'wants', rule: 'percent', value: 2000 },
  { key: 'charity', rule: 'percent', value: 1000 },
];

/** Pembagian awal penghasilan tidak tetap (12 §12); `capital` = bagian modal dagang (basis poin). */
export const irregularTemplate = (capital: number): PocketTemplate[] =>
  irregularShares(capital).map(({ key, value }) => ({
    key,
    rule: 'percent',
    value,
    isDaily: key === 'needs',
  }));

/** Warna mengikuti urutan slot tetap (needs=1, savings=2, …), tidak pernah diputar ulang. */
const COLORS: Record<string, string> = {
  needs: 'blue',
  savings: 'orange',
  buffer: 'orange',
  capital: 'magenta',
  wants: 'aqua',
  charity: 'yellow',
};

export async function createStarterPockets(
  repo: Repository<'finance_pockets'>,
  userId: string,
  nameOf: (key: string) => string,
  template: readonly PocketTemplate[],
): Promise<ReadonlyMap<string, string>> {
  const ids = new Map<string, string>();
  for (const [index, t] of template.entries()) {
    const row = await repo.create(
      {
        parent_id: t.parent ? (ids.get(t.parent) ?? null) : null,
        name: nameOf(t.key),
        color: COLORS[t.key] ?? null,
        rule: t.rule,
        rule_value: t.value,
        priority: index,
        is_daily: t.isDaily ?? false,
        due_day: null,
        rollover: 'carry',
        rollover_goal_id: null,
        is_archived: false,
      },
      // Id tetap per akun: dua perangkat yang menyiapkan Keuangan saat offline tidak menggandakan pos.
      { id: deterministicId(['finance_pockets', 'starter', userId, t.key]) },
    );
    ids.set(t.key, row.id);
  }
  return ids;
}

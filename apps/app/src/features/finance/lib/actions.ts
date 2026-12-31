import {
  allocate,
  deterministicId,
  diffRollovers,
  irregularShares,
  periodAllocated,
  periodOf,
  redividePeriod,
  salaryPeriodStart,
  toLocalDay,
  zonedDateTimeToInstant,
  type AllocPocket,
  type AllocationResult,
  type FinanceExpenseRow,
  type FinanceGoalRow,
  type FinanceIncomeRow,
  type FinancePocketRow,
  type FinanceTransferRow,
  type RolloverRow,
} from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';
import { isActivePocket } from './pockets';
import { saveDraft, splitChanged, type PocketDraft } from './rules-draft';
import { computeFinance, type FinanceState } from './use-finance';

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

export interface ExpenseInput {
  pocketId: string;
  amount: number;
  note: string;
  day: string;
  /** Catatan yang sedang diubah. */
  existing?: FinanceExpenseRow | undefined;
}

const noteOf = (text: string) => text.trim().slice(0, 200) || null;

/** Simpan uang keluar baru, atau ubahan dari `existing`. */
export async function saveExpense(
  repo: Repository<'finance_expenses'>,
  { pocketId, amount, note, day, existing }: ExpenseInput,
  { today, timeZone }: Pick<FinanceState, 'today' | 'timeZone'>,
): Promise<void> {
  const values = {
    pocket_id: pocketId,
    amount,
    note: noteOf(note),
    // Jam aslinya dipertahankan; tanggal lain dicatat tengah hari supaya tidak bergeser hari.
    spent_at:
      existing && day === toLocalDay(existing.spent_at, timeZone)
        ? existing.spent_at
        : day === today
          ? new Date().toISOString()
          : zonedDateTimeToInstant(day, '12:00', timeZone).toISOString(),
  };
  if (existing) await repo.update(existing.id, values);
  else await repo.create(values);
}

export interface IncomeInput {
  amount: number;
  receivedOn: string;
  kind: FinanceIncomeRow['kind'];
  payday: number;
  pockets: readonly FinancePocketRow[];
  incomes: readonly FinanceIncomeRow[];
  /** Paksa periode tertentu (mis. gaji yang cair lebih awal tetapi untuk bulan ini). */
  periodStart?: string;
  /** Catatan yang sedang diubah. */
  existing?: FinanceIncomeRow | undefined;
}

/** Jumlah yang tidak masuk pos mana pun; jatah induk sudah memuat bagian sub-posnya. */
function unallocatedOf(income: FinanceIncomeRow, pockets: readonly FinancePocketRow[]): number {
  const isChild = (id: string) => pockets.some((p) => p.id === id && p.parent_id !== null);
  return Object.entries(income.allocation).reduce(
    (left, [id, amount]) => (isChild(id) ? left : left - amount),
    income.amount,
  );
}

/**
 * Pratinjau pembagian sebuah uang masuk. Gaji pengganti (gaji periode yang sama dicatat ulang)
 * tidak dihitung sebagai "sudah teralokasi", supaya mengubah nominal gaji tidak melewati cicilan.
 * Mengubah catatannya saja tidak membagi ulang: pembagian lama tetap berlaku walau aturannya sudah
 * berganti.
 */
export function previewIncome(input: IncomeInput): AllocationResult & { periodStart: string } {
  const { existing, kind } = input;
  const periodStart =
    input.periodStart ??
    (kind === 'salary'
      ? salaryPeriodStart(input.receivedOn, input.payday)
      : periodOf(input.receivedOn, input.payday).start);
  if (
    existing?.amount === input.amount &&
    existing.kind === kind &&
    existing.period_start === periodStart
  ) {
    return {
      allocation: existing.allocation,
      shortfall: {},
      unallocated: unallocatedOf(existing, input.pockets),
      periodStart,
    };
  }
  const others = input.incomes.filter(
    (i) => i.id !== existing?.id && !(kind === 'salary' && i.kind === 'salary'),
  );
  const result = allocate(input.amount, toAllocPockets(input.pockets), {
    alreadyAllocated: periodAllocated(others, periodStart),
  });
  return { ...result, periodStart };
}

/** Simpan uang masuk baru, atau ubahan dari `existing`. */
export async function saveIncome(
  repo: Repository<'finance_incomes'>,
  input: IncomeInput & { note: string | null },
): Promise<void> {
  const { existing, kind } = input;
  const { allocation, periodStart } = previewIncome(input);
  const values = {
    amount: input.amount,
    received_on: input.receivedOn,
    note: input.note,
    allocation,
  };
  if (existing?.kind === kind) {
    if (kind === 'other') {
      await repo.update(existing.id, { ...values, period_start: periodStart });
      return;
    }
    if (existing.period_start === periodStart) {
      await repo.update(existing.id, values);
      return;
    }
  }
  // Id gaji dibuat dari periodenya. Pindah periode atau jenis berarti baris baru, supaya gaji
  // periode asalnya masih bisa dicatat tanpa menimpa yang ini.
  if (existing) await repo.softDelete(existing.id);
  // Gaji pengganti menimpa baris gaji yang sudah ada di periode itu (lewat id-nya), termasuk baris
  // lama yang id-nya dibuat dengan tanggal gajian sebelumnya.
  const old = kind === 'salary' ? existingSalary(input.incomes, periodStart) : undefined;
  if (old) await repo.update(old.id, values);
  else await repo.create({ ...values, period_start: periodStart, kind });
}

/**
 * Hapus target. Yang belum tercapai: uang yang disisihkan ke sana kembali ke pos asalnya. Yang sudah
 * tercapai: uangnya sudah dipakai, jadi tidak kembali.
 */
export async function deleteGoal(
  repos: { goals: Repository<'finance_goals'>; transfers: Repository<'finance_transfers'> },
  goal: FinanceGoalRow,
  transfers: readonly FinanceTransferRow[],
): Promise<void> {
  if (!goal.is_done) {
    const given = transfers.filter(
      (t) => t.deleted_at === null && t.kind === 'manual' && t.to_goal_id === goal.id,
    );
    for (const t of given) await repos.transfers.softDelete(t.id);
  }
  await repos.goals.softDelete(goal.id);
}

/**
 * Simpan pembagian: pos-posnya, lalu bila diminta bagi ulang uang masuk periode ini, lalu pindahkan
 * isi pos yang diarsipkan ke pos pilihan pengguna. Uang untuk periode yang belum mulai selalu dibagi
 * ulang: belum ada yang terpakai dari sana, jadi harus ikut cara yang baru.
 */
export async function saveSharing({
  repos,
  drafts,
  state,
  redivide,
  now,
}: {
  repos: {
    pockets: Repository<'finance_pockets'>;
    incomes: Repository<'finance_incomes'>;
    transfers: Repository<'finance_transfers'>;
  };
  drafts: readonly PocketDraft[];
  state: FinanceState;
  redivide: boolean;
  now: Date;
}): Promise<void> {
  const { rows, period } = state;
  const ids = await saveDraft(repos.pockets, drafts, rows.pockets);
  let incomes = rows.incomes;
  const starts = new Set(state.upcoming.map((i) => i.period_start));
  if (redivide) starts.add(period.start);
  if (starts.size > 0 && splitChanged(drafts, rows.pockets)) {
    const saved = new Set(ids.values());
    const pockets = toAllocPockets(await repos.pockets.list((p) => saved.has(p.id)));
    for (const start of starts) {
      const shares = redividePeriod(incomes, pockets, start);
      for (const [id, allocation] of shares) await repos.incomes.update(id, { allocation });
      incomes = incomes.map((i) => ({ ...i, allocation: shares.get(i.id) ?? i.allocation }));
    }
  }
  const leaving = drafts.filter((d) => d.archived && !d.wasArchived && d.id !== null);
  if (leaving.length === 0) return;
  // `rows.pockets` masih memuat pos itu sebagai pos aktif, jadi isinya terhitung di posnya sendiri.
  const { balances } = computeFinance(state.settings, { ...rows, incomes }, state.timeZone, now);
  for (const d of leaving) {
    const own = balances.pockets[d.key]?.own ?? 0;
    const heir = d.moveTo === null ? undefined : ids.get(d.moveTo);
    if (own === 0 || !heir) continue;
    // Pos yang minus ditutup oleh penerusnya, supaya kekurangannya tidak menggantung.
    await repos.transfers.create({
      from_pocket_id: own > 0 ? d.key : heir,
      to_pocket_id: own > 0 ? heir : d.key,
      to_goal_id: null,
      amount: Math.abs(own),
      kind: 'manual',
      period_start: period.start,
      note: null,
    });
  }
}

/**
 * Periode yang diusulkan untuk gaji yang diterima `day`. Gaji yang cair beberapa hari lebih awal
 * dihitung untuk bulan ini bila gaji bulan ini belum tercatat, selain itu untuk bulan depan.
 */
export function suggestedSalaryStart(
  day: string,
  payday: number,
  incomes: readonly FinanceIncomeRow[],
  exceptId?: string,
): string {
  const own = periodOf(day, payday);
  if (salaryPeriodStart(day, payday) === own.start) return own.start;
  const recorded = existingSalary(incomes, own.start);
  return recorded && recorded.id !== exceptId ? own.next : own.start;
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

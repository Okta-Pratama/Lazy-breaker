import {
  balanceShares,
  validateRules,
  type FinancePocketRow,
  type RuleIssue,
} from '@lazy-breaker/core';
import { parsePercent, parseRupiah } from './format';
import { nextPocketColor } from './colors';

/** Satu pos di halaman "Pembagian uang" (belum disimpan). */
export interface PocketDraft {
  key: string;
  /** null = pos baru. */
  id: string | null;
  parentKey: string | null;
  name: string;
  rule: FinancePocketRow['rule'];
  /** Teks nominal (fixed) atau persen (percent). */
  valueText: string;
  isDaily: boolean;
  dueDayText: string;
  rollover: FinancePocketRow['rollover'];
  goalId: string | null;
  color: string | null;
  archived: boolean;
  /** Sudah diarsipkan sebelum halaman ini dibuka. */
  wasArchived: boolean;
  /** Pos yang menerima isinya saat diarsipkan. */
  moveTo: string | null;
}

export function draftFrom(pockets: readonly FinancePocketRow[]): PocketDraft[] {
  return pockets.map((p) => ({
    key: p.id,
    id: p.id,
    parentKey: p.parent_id,
    name: p.name,
    rule: p.rule,
    valueText:
      p.rule === 'fixed'
        ? String(p.rule_value)
        : p.rule === 'percent'
          ? percentText(p.rule_value)
          : '',
    isDaily: p.is_daily,
    dueDayText: p.due_day === null ? '' : String(p.due_day),
    rollover: p.rollover,
    goalId: p.rollover_goal_id,
    color: p.color,
    archived: p.is_archived,
    wasArchived: p.is_archived,
    moveTo: null,
  }));
}

let counter = 0;
export function newDraft(parentKey: string | null, drafts: readonly PocketDraft[]): PocketDraft {
  counter += 1;
  return {
    key: `new-${counter}`,
    id: null,
    parentKey,
    name: '',
    rule: 'percent',
    valueText: '',
    isDaily: false,
    dueDayText: '',
    rollover: 'carry',
    goalId: null,
    color:
      parentKey === null
        ? nextPocketColor(drafts.filter((d) => !d.archived).map((d) => d.color))
        : null,
    archived: false,
    wasArchived: false,
    moveTo: null,
  };
}

export type FieldError = 'name' | 'value' | 'dueDay';

export function ruleValue(d: PocketDraft): number | null {
  if (d.rule === 'remainder') return 0;
  return d.rule === 'fixed' ? parseRupiah(d.valueText) : parsePercent(d.valueText);
}

export function dueDay(d: PocketDraft): number | null | undefined {
  if (d.dueDayText.trim() === '') return null;
  const n = Number(d.dueDayText);
  return Number.isInteger(n) && n >= 1 && n <= 31 ? n : undefined;
}

export interface DraftCheck {
  fields: Record<string, FieldError[]>;
  issues: RuleIssue[];
  ok: boolean;
}

/** Validasi per kolom + aturan pembagian (total persen 100%, satu "sisa" per tingkat). */
export function checkDraft(drafts: readonly PocketDraft[]): DraftCheck {
  const live = drafts.filter((d) => !d.archived);
  const fields: Record<string, FieldError[]> = {};
  for (const d of live) {
    const errors: FieldError[] = [];
    const name = d.name.trim();
    if (name.length < 1 || name.length > 40) errors.push('name');
    const value = ruleValue(d);
    if (
      value === null ||
      (d.rule === 'percent' && value > 10_000) ||
      (d.rule === 'fixed' && value <= 0)
    ) {
      errors.push('value');
    }
    if (dueDay(d) === undefined) errors.push('dueDay');
    if (errors.length > 0) fields[d.key] = errors;
  }
  const liveKeys = new Set(live.map((d) => d.key));
  const issues = validateRules(
    live
      .filter((d) => d.parentKey === null || liveKeys.has(d.parentKey))
      .map((d, i) => ({
        id: d.key,
        parentId: d.parentKey,
        rule: d.rule,
        value: ruleValue(d) ?? 0,
        priority: i,
      })),
  );
  return { fields, issues, ok: Object.keys(fields).length === 0 && issues.length === 0 };
}

/** Total persen per tingkat (untuk penanda "Masih 10% belum dibagi"). */
export function percentTotal(drafts: readonly PocketDraft[], parentKey: string | null): number {
  return drafts
    .filter((d) => !d.archived && d.parentKey === parentKey && d.rule === 'percent')
    .reduce((s, d) => s + (ruleValue(d) ?? 0), 0);
}

const siblingsOf = (drafts: readonly PocketDraft[], parentKey: string | null) =>
  drafts.filter((d) => !d.archived && d.parentKey === parentKey);

/** "Sesuaikan yang lain": pos persen lain di tingkat itu menyesuaikan sampai totalnya 100%. */
export function balanceDrafts(
  drafts: readonly PocketDraft[],
  parentKey: string | null,
  keepKey: string | null,
): PocketDraft[] {
  const shares = siblingsOf(drafts, parentKey)
    .filter((d) => d.rule === 'percent')
    .map((d) => ({ id: d.key, value: ruleValue(d) ?? 0 }));
  const next = balanceShares(shares, keepKey);
  return drafts.map((d) => {
    const value = next[d.key];
    return value === undefined ? d : { ...d, valueText: percentText(value) };
  });
}

/** Basis poin sebagai isian: 1250 → "12,5". */
const percentText = (basisPoints: number) => String(basisPoints / 100).replace('.', ',');

/**
 * Kira-kira berapa rupiah tiap pos dari uang masuk sebesar `basis`. Tetap dihitung selama totalnya
 * belum 100%, karena justru saat itu pengguna perlu melihat akibatnya.
 */
export function shareAmounts(drafts: readonly PocketDraft[], basis: number): Map<string, number> {
  const amounts = new Map<string, number>();
  const split = (parentKey: string | null, total: number) => {
    const siblings = siblingsOf(drafts, parentKey);
    let rest = total;
    for (const d of siblings.filter((x) => x.rule === 'fixed')) {
      const given = Math.min(ruleValue(d) ?? 0, rest);
      amounts.set(d.key, given);
      rest -= given;
    }
    const shared = rest;
    for (const d of siblings.filter((x) => x.rule === 'percent')) {
      const given = Math.floor((shared * (ruleValue(d) ?? 0)) / 10_000);
      amounts.set(d.key, given);
      rest -= given;
    }
    for (const d of siblings.filter((x) => x.rule === 'remainder')) {
      amounts.set(d.key, Math.max(0, rest));
    }
    if (parentKey === null) for (const d of siblings) split(d.key, amounts.get(d.key) ?? 0);
  };
  split(null, basis);
  return amounts;
}

/** Apakah uangnya akan terbagi berbeda (bukan sekadar ganti nama atau tanggal tagihan). */
export function splitChanged(
  drafts: readonly PocketDraft[],
  original: readonly FinancePocketRow[],
): boolean {
  const shape = (list: readonly PocketDraft[]) =>
    list
      .filter((d) => !d.archived)
      .map((d) => [d.key, d.parentKey, d.rule, ruleValue(d)].join('|'))
      .sort()
      .join();
  return shape(drafts) !== shape(draftFrom(original));
}

type PocketInput = Omit<
  FinancePocketRow,
  'id' | 'user_id' | 'created_at' | 'updated_at' | 'deleted_at'
>;

export interface PocketWriter {
  create: (input: PocketInput) => Promise<{ id: string }>;
  update: (id: string, patch: Partial<PocketInput>) => Promise<unknown>;
}

/**
 * Simpan draf: induk dulu (pos baru mendapat id), lalu anak. Prioritas = urutan di daftar.
 * Hanya pos yang berubah yang ditulis. Hasilnya: kunci draf → id pos.
 */
export async function saveDraft(
  repo: PocketWriter,
  drafts: readonly PocketDraft[],
  original: readonly FinancePocketRow[],
): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const d of drafts) if (d.id) ids.set(d.key, d.id);
  const ordered = [
    ...drafts.filter((d) => d.parentKey === null),
    ...drafts.filter((d) => d.parentKey !== null),
  ];
  for (const d of ordered) {
    if (d.archived && d.wasArchived) continue;
    const parentId = d.parentKey === null ? null : (ids.get(d.parentKey) ?? null);
    const input: PocketInput = {
      parent_id: parentId,
      name: d.name.trim(),
      color: d.color,
      rule: d.rule,
      rule_value: ruleValue(d) ?? 0,
      priority: drafts.indexOf(d),
      is_daily: d.isDaily,
      due_day: dueDay(d) ?? null,
      rollover: d.rollover,
      rollover_goal_id: d.rollover === 'to_goal' ? d.goalId : null,
      is_archived: d.archived,
    };
    if (d.id === null) {
      if (d.archived) continue;
      const row = await repo.create(input);
      ids.set(d.key, row.id);
      continue;
    }
    const old = original.find((p) => p.id === d.id);
    const changed =
      !old || (Object.keys(input) as (keyof PocketInput)[]).some((k) => input[k] !== old[k]);
    if (changed) await repo.update(d.id, input);
  }
  return ids;
}

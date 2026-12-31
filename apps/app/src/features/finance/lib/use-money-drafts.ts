import { periodOf, type MoneyDraft, type SentencePocket } from '@lazy-breaker/core';
import { runUndoable } from '@lazy-breaker/db';
import { useMemo } from 'react';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import {
  existingSalary,
  previewIncome,
  saveExpense,
  saveIncome,
  suggestedSalaryStart,
  type IncomeInput,
} from './actions';
import { formatPeriod, formatRupiah } from './format';
import { spendOptions } from './pockets';
import { useFinance } from './use-finance';

/** Catatan lama yang dipakai menebak pos; lebih jauh dari ini jarang masih berlaku. */
const KNOWN_LIMIT = 300;

export interface MoneyDrafts {
  /** Keuangan sudah disiapkan (ada posnya). */
  ready: boolean;
  today: string;
  /** Pos yang bisa dibelanjakan. */
  pockets: SentencePocket[];
  known: { note: string; pocketId: string }[];
  /** Gaji dibedakan dari uang masuk lain hanya untuk penghasilan tetap. */
  hasSalary: boolean;
  /** Gaji yang akan tergantikan bila rancangan ini disimpan. */
  replaces: (draft: MoneyDraft) => { period: string; amount: string } | null;
  /** Pembagian ke posnya belum pas 100%, jadi uang masuk belum bisa disimpan. */
  cannotDivide: (draft: MoneyDraft) => boolean;
  /** Simpan, lalu kembalikan fungsi untuk mengurungkannya. */
  save: (draft: MoneyDraft) => Promise<() => Promise<void>>;
}

/** Untuk Asisten: menyimpan rancangannya lewat jalur yang sama dengan formulir Keuangan. */
export function useMoneyDrafts(locale: string): MoneyDrafts | undefined {
  const { db } = useData();
  const state = useFinance();
  const expenses = useRepository('finance_expenses');
  const incomes = useRepository('finance_incomes');
  return useMemo(() => {
    if (!state || !expenses || !incomes) return undefined;
    const hasSalary = state.settings.incomeType === 'fixed';
    const inputOf = (draft: MoneyDraft): IncomeInput => ({
      amount: draft.amount,
      receivedOn: draft.day,
      kind: draft.salary && hasSalary ? 'salary' : 'other',
      payday: state.payday,
      pockets: state.rows.pockets,
      incomes: state.rows.incomes,
      periodStart:
        draft.salary && hasSalary
          ? suggestedSalaryStart(draft.day, state.payday, state.rows.incomes)
          : periodOf(draft.day, state.payday).start,
    });
    return {
      ready: state.settings.enabled,
      today: state.today,
      pockets: spendOptions(state).map(({ pocket }) => ({ id: pocket.id, name: pocket.name })),
      known: state.rows.expenses
        .filter((e) => e.deleted_at === null && e.note !== null)
        .sort((a, b) => b.spent_at.localeCompare(a.spent_at))
        .slice(0, KNOWN_LIMIT)
        .map((e) => ({ note: e.note ?? '', pocketId: e.pocket_id })),
      hasSalary,
      replaces: (draft) => {
        const { kind, periodStart = '' } = inputOf(draft);
        if (draft.kind === 'out' || kind !== 'salary') return null;
        const old = existingSalary(state.rows.incomes, periodStart);
        if (!old) return null;
        return {
          period: formatPeriod(periodOf(periodStart, state.payday), locale),
          amount: formatRupiah(old.amount),
        };
      },
      cannotDivide: (draft) => {
        if (draft.kind === 'out') return false;
        try {
          previewIncome(inputOf(draft));
          return false;
        } catch {
          return true;
        }
      },
      save: (draft) =>
        runUndoable(db, ['finance_expenses', 'finance_incomes'], Date.now, async () => {
          if (draft.kind === 'in') {
            const note = draft.note.trim().slice(0, 200) || null;
            await saveIncome(incomes, { ...inputOf(draft), note });
          } else if (draft.pocketId) {
            await saveExpense(expenses, { ...draft, pocketId: draft.pocketId }, state);
          }
        }),
    };
  }, [db, expenses, incomes, locale, state]);
}

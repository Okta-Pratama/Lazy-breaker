import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { useUndoableAction } from '@/shared/use-undoable';
import { existingSalary, saveIncome } from './actions';
import { formatRupiah } from './format';
import type { FinanceState } from './use-finance';

export interface SalaryQuestion {
  amount: number | null;
  busy: boolean;
  record: () => void;
}

/**
 * "Gaji bulan ini sudah masuk?" (About #112): gaji tidak dicatat otomatis karena nominal nyatanya
 * bisa berbeda. Id baris gaji dibuat dari periodenya, jadi dua perangkat tidak menggandakan.
 * `null` = tidak perlu ditanyakan.
 */
export function useSalaryQuestion(state: FinanceState | undefined): SalaryQuestion | null {
  const { t } = useTranslation();
  const repo = useRepository('finance_incomes');
  const undoable = useUndoableAction();
  const [busy, setBusy] = useState(false);
  if (state?.settings.incomeType !== 'fixed' || !repo) return null;
  if (existingSalary(state.rows.incomes, state.period.start)) return null;
  const amount = state.settings.salaryAmount;

  const record = async () => {
    if (amount === null) return;
    setBusy(true);
    try {
      await undoable(
        t('finance.income.saved', { amount: formatRupiah(amount) }),
        ['finance_incomes'],
        () =>
          saveIncome(repo, {
            amount,
            receivedOn: state.today,
            kind: 'salary',
            note: null,
            payday: state.payday,
            pockets: state.rows.pockets,
            incomes: state.rows.incomes,
            periodStart: state.period.start,
          }),
      );
    } finally {
      setBusy(false);
    }
  };
  return { amount, busy, record: () => void record() };
}

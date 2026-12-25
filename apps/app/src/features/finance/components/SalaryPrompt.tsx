import { Button } from '@lazy-breaker/ui';
import { Banknote } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { recordIncome } from '../lib/actions';
import { formatRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';

/**
 * "Gaji sudah masuk? Catat Rp…" (About #112): gaji tidak dicatat otomatis karena nominal nyata
 * bisa berbeda. Id baris gaji deterministik per periode, jadi dua perangkat tidak menggandakan.
 */
export function SalaryPrompt({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const repo = useRepository('finance_incomes');
  const [busy, setBusy] = useState(false);
  const salary = state.settings.salaryAmount;
  const recorded = state.rows.incomes.some(
    (i) => i.deleted_at === null && i.kind === 'salary' && i.period_start === state.period.start,
  );
  if (state.settings.incomeType === 'irregular' || salary === null || recorded || !repo)
    return null;

  const record = async () => {
    setBusy(true);
    try {
      await recordIncome(repo, {
        amount: salary,
        receivedOn: state.today,
        kind: 'salary',
        note: null,
        payday: state.payday,
        pockets: state.rows.pockets,
        incomes: state.rows.incomes,
        periodStart: state.period.start,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border bg-card p-6">
      <Banknote aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <p className="min-w-0 flex-1 text-sm">{t('finance.salary.prompt')}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busy} onClick={() => void record()}>
          {t('finance.salary.record', { amount: formatRupiah(salary) })}
        </Button>
        <Button asChild size="sm" variant="ghost">
          <Link to="/finance/income?kind=salary">{t('finance.salary.different')}</Link>
        </Button>
      </div>
    </section>
  );
}

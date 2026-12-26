import { averageDailySpend, bufferOffer } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import { formatRupiah } from '../lib/format';
import type { SalaryQuestion } from '../lib/use-salary-question';
import { isWaiting, type FinanceState } from '../lib/use-finance';
import type { MoveIntent } from './MoveSheet';

const BACK: BackState = { back: '/finance' };

/** Pertanyaan kecil di bawah panel, paling banyak satu dari tiap jenis. */
export function Prompts({
  state,
  salary,
  onMove,
}: {
  state: FinanceState;
  salary: SalaryQuestion | null;
  onMove: (intent: MoveIntent) => void;
}) {
  const { t } = useTranslation();
  const offer = savingsOffer(state);
  const waiting = isWaiting(state);
  if (waiting) {
    return (
      <Prompt text={t('finance.home.alreadySpent')}>
        <Button asChild size="sm" variant="outline">
          <Link to="/finance/expense/new" state={BACK}>
            {t('finance.expense.title')}
          </Link>
        </Button>
      </Prompt>
    );
  }
  const asksSalary = salary !== null && salary.amount !== null;
  if (!asksSalary && !offer) return null;
  return (
    <div className="-my-4 divide-y">
      {asksSalary ? (
        <Prompt text={t('finance.salary.prompt')}>
          <Button size="sm" variant="outline" disabled={salary.busy} onClick={salary.record}>
            {t('finance.salary.record', { amount: formatRupiah(salary.amount ?? 0) })}
          </Button>
          <Button asChild size="sm" variant="ghost">
            <Link to="/finance/income/new?kind=salary" state={BACK}>
              {t('finance.salary.different')}
            </Link>
          </Button>
        </Prompt>
      ) : null}
      {offer ? (
        <Prompt
          text={t('finance.buffer.message', {
            names: state.daily.pockets.map((p) => p.name).join(', '),
            remaining: formatRupiah(state.daily.remaining),
            available: formatRupiah(offer.available),
            buffer: offer.name,
          })}
        >
          <Button size="sm" variant="outline" onClick={() => onMove(offer.intent)}>
            {t('finance.buffer.use')}
          </Button>
        </Prompt>
      ) : null}
    </div>
  );
}

function Prompt({ text, children }: { text: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <p className="min-w-0 flex-[1_1_14rem] text-sm">{text}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

/**
 * Tawaran memakai Simpanan bulan sepi saat uang harian menipis (12 §12). Hanya menawarkan: uangnya
 * baru pindah setelah pengguna memilih nominalnya.
 */
function savingsOffer(state: FinanceState) {
  const { buffer, daily, balances, activePockets } = state;
  if (!buffer || daily.pockets.length === 0) return null;
  const available = balances.pockets[buffer.id]?.own ?? 0;
  const offer = bufferOffer({
    remaining: daily.remaining,
    buffer: available,
    dailySpend: averageDailySpend(state.rows.expenses, daily.spendIds, state.today, state.timeZone),
    coverDays: state.daysLeft,
  });
  // Tujuannya pos yang benar-benar dibelanjakan; bawaannya yang sisanya paling sedikit.
  const target = activePockets
    .filter(
      (p) =>
        p.id !== buffer.id &&
        daily.spendIds.has(p.id) &&
        !activePockets.some((c) => c.parent_id === p.id),
    )
    .sort((a, b) => (balances.pockets[a.id]?.own ?? 0) - (balances.pockets[b.id]?.own ?? 0))[0];
  if (!offer || !target) return null;
  const intent: MoveIntent = { from: buffer.id, to: target.id, amounts: offer.amounts };
  return { available, name: buffer.name, intent };
}

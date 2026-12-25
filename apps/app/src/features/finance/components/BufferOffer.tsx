import { averageDailySpend, bufferOffer, dailyAllowance } from '@lazy-breaker/core';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  TextField,
} from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatRupiah, parseRupiah } from '../lib/format';
import type { FinanceState } from '../lib/use-finance';
import { SelectField } from './Fields';

/**
 * Tawaran memakai Simpanan bulan sepi saat uang harian menipis (12 §12). Hanya menawarkan: uang
 * baru pindah setelah pengguna memilih nominalnya.
 */
export function BufferOffer({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const repo = useRepository('finance_transfers');
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [custom, setCustom] = useState<number | null>(null);
  const [pickedPocket, setPickedPocket] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { buffer, daily, balances } = state;
  if (!buffer || daily.pockets.length === 0) return null;
  const available = balances.pockets[buffer.id]?.own ?? 0;
  const offer = bufferOffer({
    remaining: daily.remaining,
    buffer: available,
    dailySpend: averageDailySpend(state.rows.expenses, daily.spendIds, state.today, state.timeZone),
    coverDays: state.daysLeft,
  });
  if (!offer) return null;

  // Tujuannya pos yang benar-benar dibelanjakan; bawaannya yang sisanya paling sedikit.
  const targets = state.activePockets
    .filter(
      (p) =>
        p.id !== buffer.id &&
        daily.spendIds.has(p.id) &&
        !state.activePockets.some((c) => c.parent_id === p.id),
    )
    .sort((a, b) => (balances.pockets[a.id]?.own ?? 0) - (balances.pockets[b.id]?.own ?? 0));
  const target = targets.find((p) => p.id === pickedPocket) ?? targets[0];
  if (!target) return null;

  const choice = picked ?? String(offer.amounts.at(-1));
  const amount = choice === 'custom' ? custom : Number(choice);
  const names = daily.pockets.map((p) => p.name).join(', ');

  const move = async () => {
    if (!repo) return;
    if (amount === null || amount <= 0 || amount > available) {
      setError(t('finance.buffer.amountError', { amount: formatRupiah(available) }));
      return;
    }
    await repo.create({
      from_pocket_id: buffer.id,
      to_pocket_id: target.id,
      to_goal_id: null,
      amount,
      kind: 'manual',
      period_start: state.period.start,
      note: null,
    });
    setOpen(false);
    setPicked(null);
    setCustom(null);
  };

  const message = t('finance.buffer.message', {
    names,
    remaining: formatRupiah(daily.remaining),
    available: formatRupiah(available),
    buffer: buffer.name,
  });
  return (
    <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-5 py-4">
      <p className="min-w-0 flex-1 basis-64 text-sm">{message}</p>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {t('finance.buffer.use')}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader closeLabel={t('common.close')}>{t('finance.buffer.title')}</SheetHeader>
          <SheetDescription className="mt-0">{message}</SheetDescription>
          {targets.length > 1 ? (
            <SelectField
              label={t('finance.buffer.to')}
              value={target.id}
              onChange={setPickedPocket}
            >
              {targets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatRupiah(balances.pockets[p.id]?.own ?? 0)})
                </option>
              ))}
            </SelectField>
          ) : null}
          <ChoiceGroup
            name="buffer-amount"
            legend={t('finance.buffer.howMuch')}
            value={choice}
            onChange={(value) => {
              setPicked(value);
              setError(null);
            }}
            className="[&>*]:flex-1 [&>*]:justify-center"
            options={[
              ...offer.amounts.map((n) => ({ value: String(n), label: formatRupiah(n) })),
              { value: 'custom', labelKey: 'finance.buffer.other' },
            ]}
          />
          {choice === 'custom' ? (
            <TextField
              label={t('finance.buffer.amount')}
              inputMode="numeric"
              placeholder="Rp0"
              value={custom === null ? '' : formatRupiah(custom)}
              error={error}
              onChange={(e) => {
                setCustom(parseRupiah(e.target.value));
                setError(null);
              }}
            />
          ) : null}
          {amount !== null && amount > 0 && amount <= available ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t('finance.buffer.after', {
                amount: formatRupiah(
                  dailyAllowance(
                    daily.remaining + amount,
                    state.daysLeft,
                    state.settings.dailyRoundTo,
                  ),
                ),
                count: state.daysLeft,
              })}
            </p>
          ) : null}
          <Button size="lg" onClick={() => void move()}>
            {amount !== null && amount > 0
              ? t('finance.buffer.move', { amount: formatRupiah(amount) })
              : t('finance.buffer.moveEmpty')}
          </Button>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            {t('finance.buffer.later')}
          </Button>
        </SheetContent>
      </Sheet>
    </section>
  );
}

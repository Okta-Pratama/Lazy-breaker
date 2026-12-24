import { previewExpense } from '@lazy-breaker/core';
import { Button, cn, TextField } from '@lazy-breaker/ui';
import { AlertTriangle } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { Keypad } from '../components/Keypad';
import { pocketColor } from '../lib/colors';
import { formatRupiah, parseRupiah } from '../lib/format';
import { useFinance } from '../lib/use-finance';

/**
 * Catat pengeluaran (12 §5): nominal → pilih pos → Simpan. Pratinjau "sisa setelah ini,
 * ±Rp…/hari" atau peringatan lewat batas sebelum disimpan.
 */
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const state = useFinance();
  const repo = useRepository('finance_expenses');
  const [amount, setAmount] = useState(0);
  const [picked, setPicked] = useState<string | null>(params.get('pocket'));
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!state)
    return (
      <Page title={t('finance.expense.title')} backTo="/finance">
        {null}
      </Page>
    );
  if (!state.settings.enabled) return <Navigate to="/finance" replace />;

  // Pengeluaran masuk ke pos "daun": pos tanpa sub-pos aktif.
  const leaves = state.activePockets.filter(
    (p) => !state.activePockets.some((c) => c.parent_id === p.id),
  );
  const topIndex = new Map(
    state.activePockets.filter((p) => p.parent_id === null).map((p, i) => [p.id, i] as const),
  );
  const colorOf = (id: string) => {
    const pocket = state.activePockets.find((p) => p.id === id);
    const top = pocket?.parent_id ?? id;
    const topPocket = state.activePockets.find((p) => p.id === top);
    return pocketColor(topPocket?.color ?? null, topIndex.get(top) ?? 0);
  };
  const pocketId = picked !== null && leaves.some((p) => p.id === picked) ? picked : null;
  const remaining = pocketId ? (state.balances.pockets[pocketId]?.own ?? 0) : 0;
  const preview =
    pocketId && amount > 0
      ? previewExpense(remaining, amount, state.daysLeft, state.settings.dailyRoundTo)
      : null;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (amount <= 0) {
      setError(t('finance.expense.amountError'));
      return;
    }
    if (!pocketId) {
      setError(t('finance.expense.pocketError'));
      return;
    }
    if (!repo) return;
    setBusy(true);
    try {
      await repo.create({
        pocket_id: pocketId,
        amount,
        spent_at: new Date().toISOString(),
        note: note.trim() === '' ? null : note.trim().slice(0, 200),
      });
      void navigate('/finance', { replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title={t('finance.expense.title')} backTo="/finance">
      <form
        onSubmit={(e) => void submit(e)}
        className="mx-auto flex max-w-md flex-col gap-4"
        noValidate
      >
        <div>
          <label htmlFor="expense-amount" className="text-sm font-medium">
            {t('finance.expense.amount')}
          </label>
          <input
            id="expense-amount"
            inputMode="numeric"
            autoComplete="off"
            value={amount === 0 ? '' : formatRupiah(amount)}
            placeholder="Rp0"
            onChange={(e) => {
              setAmount(parseRupiah(e.target.value) ?? 0);
              setError(null);
            }}
            className="mt-1.5 h-14 w-full rounded-md border border-input bg-card px-3 text-right text-3xl font-bold tabular-nums outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15"
          />
        </div>
        <Keypad
          value={amount}
          onChange={(v) => {
            setAmount(v);
            setError(null);
          }}
        />

        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t('finance.expense.pocket')}</legend>
          <div className="flex flex-wrap gap-2">
            {leaves.map((pocket) => {
              const own = state.balances.pockets[pocket.id]?.own ?? 0;
              const selected = pocket.id === pocketId;
              return (
                <label
                  key={pocket.id}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-4 py-1.5 text-sm transition-colors duration-200 outline-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                    selected && 'border-primary bg-secondary',
                  )}
                >
                  <input
                    type="radio"
                    name="pocket"
                    value={pocket.id}
                    checked={selected}
                    onChange={() => {
                      setPicked(pocket.id);
                      setError(null);
                    }}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: colorOf(pocket.id) }}
                  />
                  <span className="font-medium">{pocket.name}</span>
                  <span
                    className={cn(
                      'tabular-nums text-muted-foreground',
                      own < 0 && 'text-destructive',
                    )}
                  >
                    {formatRupiah(own)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <TextField
          label={t('finance.expense.note')}
          hint={t('finance.optional')}
          maxLength={200}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        {preview ? (
          <p
            role="status"
            className={cn(
              'flex items-start gap-2 rounded-lg border bg-card p-4 text-sm',
              preview.over ? 'border-destructive text-destructive' : 'bg-secondary',
            )}
          >
            {preview.over ? (
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
              />
            ) : null}
            {preview.over
              ? t('finance.expense.previewOver', { amount: formatRupiah(-preview.after) })
              : t('finance.expense.preview', {
                  after: formatRupiah(preview.after),
                  perDay: formatRupiah(preview.perDay),
                })}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy} size="lg">
          {t('finance.expense.save')}
        </Button>
      </form>
    </Page>
  );
}

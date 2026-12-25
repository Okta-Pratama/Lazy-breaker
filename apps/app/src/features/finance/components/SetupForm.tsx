import { irregularShares, type FinanceSettings } from '@lazy-breaker/core';
import { Button, Switch, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { createStarterPockets, irregularTemplate, STARTER_POCKETS } from '../lib/actions';
import { formatPercent, formatRupiah, parsePercent, parseRupiah } from '../lib/format';
import { updateFinanceSettings } from '../lib/settings';
import type { FinanceRows } from '../lib/use-finance';
import { CoverDaysField, IncomeTypeField } from './IncomeTypeFields';

/** Pertama kali membuka Keuangan (12 §12): jenis penghasilan, lalu contoh pembagian yang cocok. */
export function SetupForm({ rows }: { rows: FinanceRows }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const settingsRepo = useRepository('user_settings');
  const pocketsRepo = useRepository('finance_pockets');
  const [incomeType, setIncomeType] = useState<FinanceSettings['incomeType']>('fixed');
  const [coverDays, setCoverDays] = useState<FinanceSettings['coverDays']>(30);
  const [trading, setTrading] = useState(false);
  const [capitalText, setCapitalText] = useState('50');
  const [payday, setPayday] = useState('25');
  const [salary, setSalary] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasPockets = rows.pockets.some((p) => p.deleted_at === null);
  const irregular = incomeType === 'irregular';

  const capital = trading ? parsePercent(capitalText) : 0;
  const capitalValid = capital !== null && capital < 10_000 && (!trading || capital > 0);
  const shares = irregular
    ? irregularShares(capitalValid ? capital : 0)
    : STARTER_POCKETS.filter((p) => !p.parent);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const day = Number(payday);
    if (!irregular && (!Number.isInteger(day) || day < 1 || day > 31)) {
      setError(t('finance.setup.paydayError'));
      return;
    }
    if (irregular && !capitalValid) return;
    if (!settingsRepo || !pocketsRepo || !session) return;
    setBusy(true);
    try {
      const ids = hasPockets
        ? null
        : await createStarterPockets(
            pocketsRepo,
            session.userId,
            (key) => t(`finance.starter.${key}`),
            irregular ? irregularTemplate(capital ?? 0) : STARTER_POCKETS,
          );
      await updateFinanceSettings(db, settingsRepo, session.userId, {
        enabled: true,
        incomeType,
        ...(irregular
          ? { coverDays, bufferPocketId: ids?.get('buffer') ?? null }
          : { payday: day, salaryAmount: parseRupiah(salary) }),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-6 flex flex-col gap-6" noValidate>
      <IncomeTypeField value={incomeType} onChange={setIncomeType} />
      {irregular ? (
        <CoverDaysField value={coverDays} onChange={setCoverDays} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label={t('finance.setup.payday')}
            hint={t('finance.setup.paydayHint')}
            inputMode="numeric"
            value={payday}
            error={error}
            onChange={(e) => {
              setPayday(e.target.value.replace(/\D/g, '').slice(0, 2));
              setError(null);
            }}
          />
          <TextField
            label={t('finance.setup.salary')}
            hint={t('finance.setup.salaryHint')}
            inputMode="numeric"
            placeholder="Rp8.000.000"
            value={salary}
            onChange={(e) => {
              const value = parseRupiah(e.target.value);
              setSalary(value === null ? '' : formatRupiah(value));
            }}
          />
        </div>
      )}
      {!hasPockets ? (
        <section aria-labelledby="setup-shares">
          <h2 id="setup-shares" className="mb-2 text-sm font-medium">
            {t('finance.setup.templateTitle')}
          </h2>
          <div className="divide-y rounded-lg border bg-card text-sm">
            <ul className="divide-y">
              {shares.map((p) => (
                <li key={p.key} className="flex justify-between gap-3 px-4 py-3">
                  <span>{t(`finance.starter.${p.key}`)}</span>
                  <span className="tabular-nums">{formatPercent(p.value)}</span>
                </li>
              ))}
            </ul>
            {irregular ? (
              <div className="px-4 py-3">
                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span>
                    <span className="block font-medium">{t('finance.setup.trading')}</span>
                    <span className="mt-0.5 block text-muted-foreground">
                      {t('finance.setup.tradingHint')}
                    </span>
                  </span>
                  <Switch
                    aria-label={t('finance.setup.trading')}
                    checked={trading}
                    onCheckedChange={setTrading}
                  />
                </label>
                {trading ? (
                  <TextField
                    className="mt-3 max-w-56"
                    label={t('finance.setup.capital')}
                    inputMode="decimal"
                    value={capitalText}
                    error={capitalValid ? null : t('finance.setup.capitalError')}
                    onChange={(e) => setCapitalText(e.target.value)}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(irregular ? 'finance.setup.templateHintIrregular' : 'finance.setup.templateHint')}
          </p>
        </section>
      ) : null}
      <Button type="submit" size="lg" disabled={busy} className="sm:self-start">
        {t('finance.setup.start')}
      </Button>
      <p className="text-sm text-muted-foreground">{t('finance.disclaimer')}</p>
    </form>
  );
}

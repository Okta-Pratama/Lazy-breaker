import { irregularShares, type FinanceSettings } from '@lazy-breaker/core';
import { Button, Switch, TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import { createStarterPockets, irregularTemplate, STARTER_POCKETS } from '../lib/actions';
import { formatPercent, formatRupiah, parsePercent, parseRupiah } from '../lib/format';
import { parsePayday, updateFinanceSettings } from '../lib/settings';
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
  const [salary, setSalary] = useState<number | null>(null);
  const [errors, setErrors] = useState<('payday' | 'capital')[]>([]);
  const [busy, setBusy] = useState(false);
  const form = useFocusError(errors);
  const hasPockets = rows.pockets.some((p) => p.deleted_at === null);
  const irregular = incomeType === 'irregular';
  const day = parsePayday(payday);

  const capital = trading ? parsePercent(capitalText) : 0;
  const capitalValid = capital !== null && capital < 10_000 && (!trading || capital > 0);
  const shares = irregular
    ? irregularShares(capitalValid ? capital : 0)
    : STARTER_POCKETS.filter((p) => !p.parent);

  const submit = async () => {
    const wrong: ('payday' | 'capital')[] = irregular
      ? capitalValid
        ? []
        : ['capital']
      : day === null
        ? ['payday']
        : [];
    setErrors(wrong);
    if (wrong.length > 0 || !settingsRepo || !pocketsRepo || !session) return;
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
          : { payday: day ?? 1, salaryAmount: salary }),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className={`mt-6 ${SAVE_FORM_CLASS}`}
      noValidate
    >
      <div className="flex max-w-2xl min-w-0 flex-col gap-6">
        <IncomeTypeField value={incomeType} onChange={setIncomeType} />
        {irregular ? (
          <CoverDaysField value={coverDays} onChange={setCoverDays} />
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-2">
            <TextField
              label={t('finance.setup.payday')}
              hint={t('finance.setup.paydayHint')}
              inputMode="numeric"
              value={payday}
              error={errors.includes('payday') ? t('finance.setup.paydayError') : null}
              onChange={(e) => {
                setPayday(e.target.value.replace(/\D/g, '').slice(0, 2));
                setErrors([]);
              }}
            />
            <TextField
              label={t('finance.setup.salary')}
              hint={t('finance.setup.salaryHint')}
              inputMode="numeric"
              placeholder="Rp8.000.000"
              value={salary === null ? '' : formatRupiah(salary)}
              onChange={(e) => setSalary(parseRupiah(e.target.value))}
            />
          </div>
        )}
        {!hasPockets ? (
          <section aria-labelledby="setup-shares">
            <h2 id="setup-shares" className="text-sm font-medium">
              {t('finance.setup.templateTitle')}
            </h2>
            <p className="mt-1 mb-2 text-sm text-muted-foreground">
              {t(irregular ? 'finance.setup.templateHintIrregular' : 'finance.setup.templateHint')}
            </p>
            <ul className="divide-y border-y text-sm">
              {shares.map((p) => (
                <li key={p.key} className="flex justify-between gap-4 py-3">
                  <span>{t(`finance.starter.${p.key}`)}</span>
                  <span className="tabular-nums">{formatPercent(p.value)}</span>
                </li>
              ))}
              {irregular ? (
                <li className="py-3">
                  <label className="flex cursor-pointer items-center justify-between gap-4">
                    <span>
                      <span className="block font-medium">{t('finance.setup.trading')}</span>
                      <span className="mt-1 block text-muted-foreground">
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
                      className="mt-4"
                      inputClassName="max-w-32"
                      label={t('finance.setup.capital')}
                      inputMode="decimal"
                      value={capitalText}
                      error={
                        capitalValid && !errors.includes('capital')
                          ? null
                          : t('finance.setup.capitalError')
                      }
                      onChange={(e) => {
                        setCapitalText(e.target.value);
                        setErrors([]);
                      }}
                    />
                  ) : null}
                </li>
              ) : null}
            </ul>
          </section>
        ) : null}
        <p className="text-sm text-muted-foreground">{t('finance.disclaimer')}</p>
      </div>
      <SaveBar>
        <Button type="submit" size="lg" disabled={busy} className="flex-1">
          {t('finance.setup.start')}
        </Button>
      </SaveBar>
    </form>
  );
}

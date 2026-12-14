import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { formatRupiah, parseRupiah } from '../lib/format';
import { updateFinanceSettings } from '../lib/settings';
import type { FinanceState } from '../lib/use-finance';

/** Gaji berulang: tanggal gajian + nominal biasa (12 §5 Pemasukan). */
export function SalarySettings({ state }: { state: FinanceState }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const repo = useRepository('user_settings');
  const [payday, setPayday] = useState(String(state.settings.payday));
  const [salary, setSalary] = useState<number | null>(state.settings.salaryAmount);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const day = Number(payday);
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      setError(t('finance.setup.paydayError'));
      return;
    }
    if (!repo || !session) return;
    await updateFinanceSettings(db, repo, session.userId, { payday: day, salaryAmount: salary });
    setSaved(true);
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4" noValidate>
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
            setSaved(false);
          }}
        />
        <TextField
          label={t('finance.setup.salary')}
          hint={t('finance.setup.salaryHint')}
          inputMode="numeric"
          placeholder="Rp8.000.000"
          value={salary === null ? '' : formatRupiah(salary)}
          onChange={(e) => {
            setSalary(parseRupiah(e.target.value));
            setSaved(false);
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">{t('finance.income.paydayNote')}</p>
      {saved ? (
        <p role="status" className="text-sm font-medium text-success">
          {t('finance.saved')}
        </p>
      ) : null}
      <Button type="submit" variant="outline" className="self-start">
        {t('finance.income.saveSalary')}
      </Button>
    </form>
  );
}

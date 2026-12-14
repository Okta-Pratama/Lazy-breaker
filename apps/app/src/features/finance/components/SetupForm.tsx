import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  TextField,
} from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { createStarterPockets, STARTER_POCKETS } from '../lib/actions';
import { formatPercent, formatRupiah, parseRupiah } from '../lib/format';
import { updateFinanceSettings } from '../lib/settings';
import type { FinanceRows } from '../lib/use-finance';

/** Pertama kali membuka Keuangan: tanggal gajian, gaji (opsional), templat pos 50/20/20/10. */
export function SetupForm({ rows }: { rows: FinanceRows }) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const settingsRepo = useRepository('user_settings');
  const pocketsRepo = useRepository('finance_pockets');
  const [payday, setPayday] = useState('25');
  const [salary, setSalary] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasPockets = rows.pockets.some((p) => p.deleted_at === null);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    const day = Number(payday);
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      setError(t('finance.setup.paydayError'));
      return;
    }
    if (!settingsRepo || !pocketsRepo || !session) return;
    setBusy(true);
    try {
      if (!hasPockets)
        await createStarterPockets(pocketsRepo, session.userId, (key) =>
          t(`finance.starter.${key}`),
        );
      await updateFinanceSettings(db, settingsRepo, session.userId, {
        enabled: true,
        payday: day,
        salaryAmount: parseRupiah(salary),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="mt-5">
      <CardHeader>
        <CardTitle>{t('finance.setup.title')}</CardTitle>
        <CardDescription>{t('finance.setup.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4" noValidate>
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
          {!hasPockets ? (
            <div>
              <p className="text-sm font-medium">{t('finance.setup.templateTitle')}</p>
              <ul className="mt-1 text-sm text-muted-foreground">
                {STARTER_POCKETS.filter((p) => !p.parent).map((p) => (
                  <li key={p.key}>
                    {t(`finance.starter.${p.key}`)} · {formatPercent(p.value)}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('finance.setup.templateHint')}
              </p>
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">{t('finance.disclaimer')}</p>
          <Button type="submit" disabled={busy} className="self-start">
            {t('finance.setup.start')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

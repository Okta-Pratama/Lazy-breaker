import { Button, TextField } from '@lazy-breaker/ui';
import { ShieldCheck } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';

type Problem = 'wrong' | 'offline' | 'failed';

/**
 * Meminta password akun admin sebelum mengubah katalog (About #64). Password dicek dengan masuk
 * ulang ke akun yang sama; sesi baru itu yang membuat server mengizinkan perubahan 15 menit.
 */
export function AdminPasswordForm({
  onConfirmed,
  onCancel,
}: {
  onConfirmed: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const { auth, session } = useData();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const email = session?.email;
    if (!email || !password) {
      setProblem('wrong');
      return;
    }
    setBusy(true);
    setProblem(null);
    const result = await auth.signIn(email, password);
    setBusy(false);
    if (result.ok) {
      setPassword('');
      onConfirmed();
    } else if (result.reason === 'invalid_credentials') setProblem('wrong');
    else if (result.reason === 'network') setProblem('offline');
    else setProblem('failed');
  }

  return (
    <form
      aria-labelledby="admin-confirm-title"
      className="flex flex-col gap-3 rounded-lg border border-primary/40 bg-primary/5 p-4"
      onSubmit={(e) => void submit(e)}
      noValidate
    >
      <div className="flex items-start gap-2">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 text-primary" strokeWidth={1.75} />
        <div>
          <h3 id="admin-confirm-title" className="text-sm font-semibold">
            {t('books.admin.confirm.title')}
          </h3>
          <p className="text-xs text-muted-foreground">{t('books.admin.confirm.description')}</p>
        </div>
      </div>
      <TextField
        label={t('books.admin.confirm.password')}
        type="password"
        autoComplete="current-password"
        autoFocus
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={problem ? t(`books.admin.confirm.errors.${problem}`) : null}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {t('books.admin.confirm.submit')}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('books.admin.cancel')}
        </Button>
      </div>
    </form>
  );
}

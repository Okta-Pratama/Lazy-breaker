import { Button, Sheet, SheetContent, SheetHeader, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { authErrorMessage } from '@/features/auth';
import { SheetActions } from '@/shared/SheetActions';
import { useFocusError } from '@/shared/use-focus-error';
import { EMAIL_RE } from '@/shared/use-form-field';
import { BellPicture } from '@/shared/pictures/BellPicture';

/** Ganti email. Emailnya baru berganti setelah tautan di kedua alamat dibuka. */
export function EmailSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader picture={<BellPicture />} closeLabel={t('common.close')}>
          {t('account.changeEmail')}
        </SheetHeader>
        <EmailForm onClose={onClose} />
      </SheetContent>
    </Sheet>
  );
}

function EmailForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { auth, session } = useData();
  const current = session?.email ?? '';
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useFocusError(errors);

  const save = async (e: SyntheticEvent) => {
    e.preventDefault();
    const next = email.trim();
    setFailed(null);
    if (!EMAIL_RE.test(next) || next.toLowerCase() === current.toLowerCase()) {
      setErrors([t(EMAIL_RE.test(next) ? 'account.sameEmail' : 'auth.validation.email')]);
      return;
    }
    setBusy(true);
    const result = await auth.updateEmail(next);
    setBusy(false);
    if (result.ok) setSentTo(next);
    else setFailed(authErrorMessage(t, result.reason));
  };

  if (sentTo) {
    return (
      <>
        <div role="status" className="text-sm">
          <p className="font-medium">{t('account.emailSent')}</p>
          <ul className="mt-2 list-disc pl-5">
            <li className="wrap-anywhere">{current}</li>
            <li className="wrap-anywhere">{sentTo}</li>
          </ul>
          <p className="mt-2 text-muted-foreground">{t('account.emailPending')}</p>
        </div>
        <SheetActions>
          <Button size="lg" onClick={onClose}>
            {t('account.understood')}
          </Button>
        </SheetActions>
      </>
    );
  }
  return (
    <form ref={form} noValidate className="flex flex-col gap-6" onSubmit={(e) => void save(e)}>
      <p className="text-sm">
        <span className="block text-muted-foreground">{t('account.currentEmail')}</span>
        <span className="block wrap-anywhere">{current}</span>
      </p>
      <TextField
        label={t('account.newEmail')}
        type="email"
        inputMode="email"
        autoComplete="email"
        value={email}
        error={errors[0] ?? null}
        onChange={(e) => {
          setEmail(e.target.value);
          setErrors([]);
        }}
      />
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {failed}
        </p>
      ) : null}
      <SheetActions>
        <Button type="button" size="lg" variant="outline" onClick={onClose}>
          {t('settings.account.cancel')}
        </Button>
        <Button type="submit" size="lg" disabled={busy}>
          {t('account.sendLinks')}
        </Button>
      </SheetActions>
    </form>
  );
}

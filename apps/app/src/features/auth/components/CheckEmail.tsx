import { Button } from '@lazy-breaker/ui';
import { MailCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { authErrorMessage } from '../lib/error-message';
import { FormAlert } from './AuthLayout';

const COOLDOWN_S = 60;

/** Setelah mendaftar: tunggu email aktivasi, kirim ulang, atau perbaiki alamat yang salah. */
export function CheckEmail({ email, onWrongEmail }: { email: string; onWrongEmail: () => void }) {
  const { t } = useTranslation();
  const { auth } = useData();
  // Server menolak kiriman beruntun, jadi tombol baru aktif setelah jedanya lewat.
  const [wait, setWait] = useState(COOLDOWN_S);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function resend() {
    setError(null);
    setResent(false);
    setWait(COOLDOWN_S);
    const result = await auth.resendConfirmation(email);
    if (result.ok) setResent(true);
    else setError(authErrorMessage(t, result.reason));
  }

  return (
    <div className="flex flex-col gap-5">
      <span className="flex size-12 items-center justify-center rounded-lg bg-secondary">
        <MailCheck aria-hidden="true" className="size-6" strokeWidth={1.75} />
      </span>
      <div className="flex flex-col gap-2">
        <h2 className="text-base font-semibold">{t('auth.signUp.checkEmailTitle')}</h2>
        <p className="text-sm text-muted-foreground">
          {t('auth.signUp.checkEmailDescription', { email })}
        </p>
        <p className="text-sm text-muted-foreground">{t('auth.signUp.checkSpam')}</p>
      </div>
      <FormAlert message={error} />
      <p role="status" className="text-sm font-medium empty:hidden">
        {resent ? t('auth.signUp.resent') : null}
      </p>
      <div className="flex flex-col gap-2">
        <Button asChild>
          <Link to="/auth/sign-in">{t('auth.signIn.submit')}</Link>
        </Button>
        <Button variant="outline" disabled={wait > 0} onClick={() => void resend()}>
          {wait > 0 ? t('auth.signUp.resendIn', { seconds: wait }) : t('auth.signUp.resend')}
        </Button>
        <Button variant="ghost" onClick={onWrongEmail}>
          {t('auth.signUp.wrongEmail')}
        </Button>
      </div>
    </div>
  );
}

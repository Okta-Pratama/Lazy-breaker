import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { AuthLayout, FormAlert } from '../components/AuthLayout';
import { authErrorMessage } from '../lib/error-message';
import { EMAIL_RE, useFormField } from '@/shared/use-form-field';

export function Component() {
  const { t } = useTranslation();
  const { auth } = useData();
  const email = useFormField((v) => (EMAIL_RE.test(v.trim()) ? null : t('auth.validation.email')));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    email.touch();
    if (!email.valid) return;
    setBusy(true);
    setError(null);
    const result = await auth.requestPasswordReset(email.value.trim());
    setBusy(false);
    // Kabar yang sama untuk email terdaftar maupun tidak (mencegah menebak akun orang).
    if (result.ok) setSent(true);
    else setError(authErrorMessage(t, result.reason));
  }

  return (
    <AuthLayout
      door="key"
      title={t('auth.forgot.title')}
      description={t('auth.forgot.description')}
      footer={
        <Link
          to="/auth/sign-in"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('auth.forgot.back')}
        </Link>
      }
    >
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <FormAlert message={error} />
        {sent ? (
          <p role="status" className="rounded-md bg-secondary px-3 py-2 text-sm">
            {t('auth.forgot.sent')}
          </p>
        ) : null}
        <TextField
          label={t('auth.fields.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          error={email.error}
          {...email.inputProps}
        />
        <Button type="submit" disabled={busy}>
          {t('auth.forgot.submit')}
        </Button>
      </form>
    </AuthLayout>
  );
}

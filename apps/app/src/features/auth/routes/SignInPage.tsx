import { PasswordField } from '@/shared/PasswordField';
import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { AuthLayout, FormAlert } from '../components/AuthLayout';
import { authErrorMessage } from '../lib/error-message';
import { EMAIL_RE, MIN_PASSWORD, useFormField } from '@/shared/use-form-field';

export function Component() {
  const { t } = useTranslation();
  const { auth } = useData();
  const navigate = useNavigate();
  const email = useFormField((v) => (EMAIL_RE.test(v.trim()) ? null : t('auth.validation.email')));
  const password = useFormField((v) =>
    v.length >= MIN_PASSWORD ? null : t('auth.validation.passwordMin'),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    email.touch();
    password.touch();
    if (!email.valid || !password.valid) return;
    setBusy(true);
    setError(null);
    const result = await auth.signIn(email.value.trim(), password.value);
    setBusy(false);
    if (result.ok) void navigate('/', { replace: true });
    else setError(authErrorMessage(t, result.reason));
  }

  return (
    <AuthLayout
      title={t('auth.signIn.title')}
      description={t('auth.signIn.description')}
      footer={
        <>
          {t('auth.signIn.noAccount')}{' '}
          <Link
            to="/auth/sign-up"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t('auth.signUp.title')}
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <FormAlert message={error} />
        <TextField
          label={t('auth.fields.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t('auth.fields.emailPlaceholder')}
          error={email.error}
          {...email.inputProps}
        />
        <PasswordField
          label={t('auth.fields.password')}
          autoComplete="current-password"
          error={password.error}
          {...password.inputProps}
        />
        <Link
          to="/auth/forgot"
          className="self-end text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {t('auth.forgot.link')}
        </Link>
        <Button type="submit" disabled={busy}>
          {t('auth.signIn.submit')}
        </Button>
      </form>
    </AuthLayout>
  );
}

import { Button, EmptyState, TextField } from '@lazy-breaker/ui';
import { MailCheck } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { AuthLayout, FormAlert } from '../components/AuthLayout';
import { authErrorMessage } from '../lib/error-message';
import { EMAIL_RE, MIN_PASSWORD, useFormField } from '@/shared/use-form-field';

export function Component() {
  const { t } = useTranslation();
  const { auth } = useData();
  const name = useFormField((v) =>
    v.trim().length >= 1 && v.trim().length <= 60 ? null : t('auth.validation.name'),
  );
  const email = useFormField((v) => (EMAIL_RE.test(v.trim()) ? null : t('auth.validation.email')));
  const password = useFormField((v) =>
    v.length >= MIN_PASSWORD ? null : t('auth.validation.passwordMin'),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    for (const f of [name, email, password]) f.touch();
    if (!name.valid || !email.valid || !password.valid) return;
    setBusy(true);
    setError(null);
    const result = await auth.signUp({
      email: email.value.trim(),
      password: password.value,
      displayName: name.value.trim(),
    });
    setBusy(false);
    if (result.ok) setSentTo(email.value.trim());
    else setError(authErrorMessage(t, result.reason));
  }

  if (sentTo) {
    return (
      <AuthLayout title={t('auth.signUp.title')}>
        <EmptyState
          icon={MailCheck}
          title={t('auth.signUp.checkEmailTitle')}
          description={t('auth.signUp.checkEmailDescription', { email: sentTo })}
          action={{ label: t('auth.signIn.submit'), href: '/auth/sign-in' }}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t('auth.signUp.title')}
      description={t('auth.signUp.description')}
      footer={
        <>
          {t('auth.signUp.haveAccount')}{' '}
          <Link
            to="/auth/sign-in"
            className="font-semibold text-primary underline-offset-4 hover:underline"
          >
            {t('auth.signIn.submit')}
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <FormAlert message={error} />
        <TextField
          label={t('auth.fields.name')}
          autoComplete="nickname"
          maxLength={60}
          error={name.error}
          {...name.inputProps}
        />
        <TextField
          label={t('auth.fields.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t('auth.fields.emailPlaceholder')}
          error={email.error}
          {...email.inputProps}
        />
        <TextField
          label={t('auth.fields.password')}
          type="password"
          autoComplete="new-password"
          hint={t('auth.validation.passwordHint')}
          error={password.error}
          {...password.inputProps}
        />
        <Button type="submit" disabled={busy}>
          {t('auth.signUp.submit')}
        </Button>
      </form>
    </AuthLayout>
  );
}

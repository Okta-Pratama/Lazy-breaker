import { PasswordField } from '@/shared/PasswordField';
import { Button } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { AuthLayout, FormAlert } from '../components/AuthLayout';
import { authErrorMessage } from '../lib/error-message';
import { MIN_PASSWORD, useFormField } from '@/shared/use-form-field';

/** Dibuka dari tautan email reset; Supabase sudah memasang sesi pemulihan dari URL. */
export function Component() {
  const { t } = useTranslation();
  const { auth, session } = useData();
  const navigate = useNavigate();
  const password = useFormField((v) =>
    v.length >= MIN_PASSWORD ? null : t('auth.validation.passwordMin'),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    password.touch();
    if (!password.valid) return;
    setBusy(true);
    setError(null);
    const result = await auth.updatePassword(password.value);
    setBusy(false);
    if (result.ok) void navigate('/', { replace: true });
    else setError(authErrorMessage(t, result.reason));
  }

  if (session === null) {
    return (
      <AuthLayout door="key" title={t('auth.reset.title')} description={t('auth.reset.expired')}>
        <Button asChild>
          <Link to="/auth/forgot">{t('auth.forgot.submit')}</Link>
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout door="key" title={t('auth.reset.title')} description={t('auth.reset.description')}>
      <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <FormAlert message={error} />
        <PasswordField
          label={t('auth.fields.newPassword')}
          autoComplete="new-password"
          hint={t('auth.validation.passwordHint')}
          error={password.error}
          {...password.inputProps}
        />
        <Button type="submit" disabled={busy}>
          {t('auth.reset.submit')}
        </Button>
      </form>
    </AuthLayout>
  );
}

import { Button, Card, CardContent, CardHeader, CardTitle, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import type { AuthResult } from '@/app/data/auth-service';
import { authErrorMessage } from '@/features/auth';
import { PasswordField } from '@/shared/PasswordField';
import { EMAIL_RE, MIN_PASSWORD, useFormField } from '@/shared/use-form-field';

function Result({ value }: { value: { ok: boolean; text: string } | null }) {
  if (!value) return null;
  return (
    <p
      role={value.ok ? 'status' : 'alert'}
      className={value.ok ? 'text-sm font-medium' : 'text-sm text-destructive'}
    >
      {value.text}
    </p>
  );
}

function useSubmit(success: string) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(action: () => Promise<AuthResult>): Promise<boolean> {
    setBusy(true);
    setResult(null);
    const reply = await action();
    setBusy(false);
    setResult(
      reply.ok
        ? { ok: true, text: success }
        : { ok: false, text: authErrorMessage(t, reply.reason) },
    );
    return reply.ok;
  }
  return { busy, result, submit };
}

/** Ganti email dan kata sandi. Keduanya butuh koneksi. */
export function LoginSection() {
  const { t } = useTranslation();
  const { auth, session } = useData();
  const current = session?.email ?? '';
  const email = useFormField(
    (v) => (EMAIL_RE.test(v.trim()) ? null : t('auth.validation.email')),
    current,
  );
  const required = (v: string) =>
    v.length >= MIN_PASSWORD ? null : t('auth.validation.passwordMin');
  const oldPassword = useFormField(required);
  const newPassword = useFormField(required);
  const emailForm = useSubmit(t('account.emailSent'));
  const passwordForm = useSubmit(t('account.passwordSaved'));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.login')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(e: SyntheticEvent) => {
            e.preventDefault();
            email.touch();
            if (!email.valid) return;
            void emailForm.submit(() => auth.updateEmail(email.value.trim()));
          }}
        >
          <TextField
            label={t('auth.fields.email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            hint={t('account.emailHint')}
            error={email.error}
            {...email.inputProps}
          />
          <Button
            type="submit"
            variant="outline"
            className="self-start"
            disabled={emailForm.busy || email.value.trim() === current}
          >
            {t('account.changeEmail')}
          </Button>
          <Result value={emailForm.result} />
        </form>
        <form
          noValidate
          className="flex flex-col gap-3 border-t pt-6"
          onSubmit={(e: SyntheticEvent) => {
            e.preventDefault();
            oldPassword.touch();
            newPassword.touch();
            if (!oldPassword.valid || !newPassword.valid) return;
            void passwordForm.submit(async () => {
              // Sesi yang tertinggal terbuka tidak cukup untuk mengambil alih akun.
              const check = await auth.signIn(current, oldPassword.value);
              return check.ok ? auth.updatePassword(newPassword.value) : check;
            });
          }}
        >
          <PasswordField
            label={t('account.currentPassword')}
            autoComplete="current-password"
            error={oldPassword.error}
            {...oldPassword.inputProps}
          />
          <PasswordField
            label={t('auth.fields.newPassword')}
            autoComplete="new-password"
            hint={t('auth.validation.passwordHint')}
            error={newPassword.error}
            {...newPassword.inputProps}
          />
          <Button
            type="submit"
            variant="outline"
            className="self-start"
            disabled={passwordForm.busy}
          >
            {t('account.changePassword')}
          </Button>
          <Result value={passwordForm.result} />
        </form>
      </CardContent>
    </Card>
  );
}

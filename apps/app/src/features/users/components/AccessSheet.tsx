import type { ManagedUserDetail } from '@lazy-breaker/core';
import { AdminError } from '@lazy-breaker/db';
import { Button, Sheet, SheetContent, SheetHeader } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { authErrorMessage } from '@/features/auth';
import { PasswordField } from '@/shared/PasswordField';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoStore } from '@/shared/undo-store';
import { USERS_KEY } from '../lib/keys';

export type AccessAction = 'disable' | 'enable' | 'grant' | 'revoke';

/** Menanyakan dulu, lalu meminta kata sandi hanya bila server memintanya (About #283). */
export function AccessSheet({
  user,
  action,
  onClose,
}: {
  user: ManagedUserDetail;
  action: AccessAction | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={action !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent aria-describedby={undefined}>
        {action ? (
          <>
            <SheetHeader closeLabel={t('common.close')}>
              {t(`users.ask.${action}.title`, { name: user.name })}
            </SheetHeader>
            <AccessForm user={user} action={action} onClose={onClose} />
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function AccessForm({
  user,
  action,
  onClose,
}: {
  user: ManagedUserDetail;
  action: AccessAction;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { admin, auth, session } = useData();
  const queryClient = useQueryClient();
  const show = useUndoStore((s) => s.show);
  const email = session?.email ?? '';
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (): Promise<boolean> => {
    if (asking) {
      if (!password) {
        setWrong(t('account.fillPassword'));
        return false;
      }
      const check = await auth.signIn(email, password);
      if (!check.ok) {
        if (check.reason === 'invalid_credentials') setWrong(t('account.wrongPassword'));
        else setError(authErrorMessage(t, check.reason));
        return false;
      }
    }
    try {
      if (action === 'grant' || action === 'revoke') {
        await admin.setAdmin(user.id, action === 'grant');
      } else await admin.setDisabled(user.id, action === 'disable');
      return true;
    } catch (e) {
      const reason = e instanceof AdminError ? e.reason : 'failed';
      if (reason === 'confirm_password' && !asking) setAsking(true);
      else setError(t(`users.errors.${reason}`));
      return false;
    }
  };
  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setWrong(null);
    const done = await run();
    setBusy(false);
    if (!done) return;
    onClose();
    show({ message: t(`users.ask.${action}.done`, { name: user.name }) });
    await queryClient.invalidateQueries({ queryKey: USERS_KEY });
    // Mencabut diri sendiri: menu admin ikut hilang.
    if (user.id === session?.userId) {
      await queryClient.invalidateQueries({ queryKey: ['app-admin'] });
    }
  };

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => void submit(e)}>
      <p className="text-muted-foreground">{t(`users.ask.${action}.body`, { name: user.name })}</p>
      {asking ? (
        <>
          {/* Untuk pengelola kata sandi, supaya tahu akun mana yang diminta. */}
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <PasswordField
            label={t('users.ask.password')}
            hint={t('users.ask.passwordHint')}
            autoComplete="current-password"
            autoFocus
            value={password}
            error={wrong}
            onChange={(e) => {
              setPassword(e.target.value);
              setWrong(null);
            }}
          />
        </>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <SheetActions>
        <Button type="button" size="lg" variant="outline" onClick={onClose}>
          {t('users.ask.cancel')}
        </Button>
        <Button
          type="submit"
          size="lg"
          variant={action === 'disable' ? 'destructive' : 'default'}
          disabled={busy}
        >
          {t(`users.ask.${action}.confirm`)}
        </Button>
      </SheetActions>
    </form>
  );
}

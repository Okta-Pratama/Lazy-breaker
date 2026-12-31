import { Button, Sheet, SheetContent, SheetHeader } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { AuthErrorReason } from '@/app/data/auth-service';
import { useData } from '@/app/data/data-context';
import { authErrorMessage } from '@/features/auth';
import { PasswordField } from '@/shared/PasswordField';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoStore } from '@/shared/undo-store';
import { useFocusError } from '@/shared/use-focus-error';
import { MIN_PASSWORD } from '@/shared/use-form-field';
import { PadlockPicture } from '@/shared/pictures/PadlockPicture';

/** Ganti kata sandi. Isinya dilepas saat lembar tertutup, jadi sandinya tidak tertinggal di layar. */
export function PasswordSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent aria-describedby={undefined}>
        <SheetHeader picture={<PadlockPicture />} closeLabel={t('common.close')}>
          {t('account.changePassword')}
        </SheetHeader>
        <PasswordForm onClose={onClose} />
      </SheetContent>
    </Sheet>
  );
}

interface Errors {
  old?: string;
  next?: string;
  /** Bukan salah isiannya, mis. tidak ada internet. */
  other?: string;
}

function PasswordForm({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const { auth, session } = useData();
  const email = session?.email ?? '';
  const show = useUndoStore((s) => s.show);
  const [old, setOld] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [checked, setChecked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const form = useFocusError(checked);

  const reject = (found: Errors) => {
    setErrors(found);
    setChecked(Object.values(found));
  };
  const explain = (reason: AuthErrorReason): Errors => {
    if (reason === 'invalid_credentials') return { old: t('account.wrongPassword') };
    const text = authErrorMessage(t, reason);
    return reason === 'weak_password' || reason === 'same_password'
      ? { next: text }
      : { other: text };
  };
  const run = async (
    action: () => Promise<{ ok: true } | { ok: false; reason: AuthErrorReason }>,
  ) => {
    setBusy(true);
    setErrors({});
    const result = await action();
    setBusy(false);
    if (!result.ok) reject(explain(result.reason));
    return result.ok;
  };

  const save = async (e: SyntheticEvent) => {
    e.preventDefault();
    const found: Errors = {
      ...(old ? {} : { old: t('account.fillPassword') }),
      ...(next.length < MIN_PASSWORD
        ? { next: t('auth.validation.passwordMin') }
        : next === old
          ? { next: t('auth.errors.same_password') }
          : {}),
    };
    if (Object.keys(found).length > 0) {
      reject(found);
      return;
    }
    const ok = await run(async () => {
      // Sesi yang tertinggal terbuka tidak cukup untuk mengambil alih akun.
      const check = await auth.signIn(email, old);
      return check.ok ? auth.updatePassword(next) : check;
    });
    if (!ok) return;
    onClose();
    show({ message: t('account.passwordSaved') });
  };
  const forgot = async () => {
    if (await run(() => auth.requestPasswordReset(email))) setSent(true);
  };

  return (
    <form ref={form} noValidate className="flex flex-col gap-6" onSubmit={(e) => void save(e)}>
      {/* Untuk pengelola kata sandi: tanpa ini sandi barunya disimpan tanpa nama akun. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      <div>
        <PasswordField
          label={t('account.currentPassword')}
          autoComplete="current-password"
          value={old}
          error={errors.old ?? null}
          onChange={(e) => {
            setOld(e.target.value);
            setErrors((found) => ({ ...found, old: undefined }));
          }}
        />
        {sent ? (
          <p role="status" className="mt-2 text-sm">
            {t('account.resetSent', { email })}
          </p>
        ) : (
          <Button
            type="button"
            variant="link"
            size="link"
            className="mt-1"
            disabled={busy}
            onClick={() => void forgot()}
          >
            {t('auth.forgot.link')}
          </Button>
        )}
      </div>
      <PasswordField
        label={t('auth.fields.newPassword')}
        autoComplete="new-password"
        hint={t('auth.validation.passwordHint')}
        value={next}
        error={errors.next ?? null}
        onChange={(e) => {
          setNext(e.target.value);
          setErrors((found) => ({ ...found, next: undefined }));
        }}
      />
      {errors.other ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.other}
        </p>
      ) : null}
      <SheetActions>
        <Button type="button" size="lg" variant="outline" onClick={onClose}>
          {t('settings.account.cancel')}
        </Button>
        <Button type="submit" size="lg" disabled={busy}>
          {t('account.changePassword')}
        </Button>
      </SheetActions>
    </form>
  );
}

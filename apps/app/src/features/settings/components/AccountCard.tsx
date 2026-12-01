import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useLiveRows } from '@lazy-breaker/db';

/**
 * Akun & keluar. Keluar menghapus semua data di perangkat ini; jika masih ada perubahan yang
 * belum terkirim, pengguna diberi tahu dulu karena perubahan itu akan hilang.
 */
export function AccountCard() {
  const { t } = useTranslation();
  const { db, session, signOut } = useData();
  const pending = useLiveRows(() => db.outbox.count(), [db]) ?? 0;
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function leave() {
    setBusy(true);
    await signOut();
    void navigate('/onboarding', { replace: true });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('settings.account.title')}</CardTitle>
        <CardDescription>{session?.email ?? ''}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {confirming ? (
          <div
            role="alertdialog"
            aria-labelledby="sign-out-warning"
            className="flex flex-col gap-3 rounded-md border border-destructive/40 p-3"
          >
            <p id="sign-out-warning" className="text-sm">
              {t('settings.account.pendingWarning', { count: pending })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={() => void leave()} disabled={busy}>
                {t('settings.account.confirmSignOut')}
              </Button>
              <Button variant="ghost" onClick={() => setConfirming(false)} disabled={busy}>
                {t('settings.account.cancel')}
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="outline"
            className="self-start"
            disabled={busy}
            onClick={() => (pending > 0 ? setConfirming(true) : void leave())}
          >
            <LogOut aria-hidden="true" strokeWidth={1.75} />
            {t('settings.account.signOut')}
          </Button>
        )}
        <p className="text-xs text-muted-foreground">{t('settings.account.signOutHint')}</p>
      </CardContent>
    </Card>
  );
}

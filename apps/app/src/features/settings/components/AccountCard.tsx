import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { LogOut } from 'lucide-react';
import { useCallback, useState } from 'react';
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
  // Antrean gagal (outbox_dead) juga hilang saat keluar, jadi ikut dihitung.
  const countPending = useCallback(
    async () => (await db.outbox.count()) + (await db.outbox_dead.count()),
    [db],
  );
  const pending = useLiveRows(countPending, [countPending]) ?? 0;
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [counted, setCounted] = useState(0);
  const [busy, setBusy] = useState(false);

  async function leave() {
    setBusy(true);
    await signOut();
    // Rute utama memilih tujuan sendiri: landing di web, selamat datang di aplikasi.
    void navigate('/', { replace: true });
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
              {t('settings.account.pendingWarning', { count: Math.max(pending, counted) })}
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
            onClick={() => {
              // Dihitung ulang saat diklik: hitungan live bisa belum termuat (masih 0) sehingga
              // perubahan yang belum terkirim terhapus tanpa peringatan.
              void countPending().then((count) => {
                setCounted(count);
                if (count > 0) setConfirming(true);
                else void leave();
              });
            }}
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

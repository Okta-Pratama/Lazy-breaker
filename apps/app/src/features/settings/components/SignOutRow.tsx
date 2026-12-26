import { useLiveRows, type LazyBreakerDb } from '@lazy-breaker/db';
import { ConfirmDialog } from '@lazy-breaker/ui';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { ActionRow } from '@/shared/LinkRows';

/** Yang ditolak server juga hanya ada di perangkat ini, jadi ikut hilang saat keluar. */
const countUnsent = async (db: LazyBreakerDb) => ({
  waiting: await db.outbox.count(),
  rejected: await db.outbox_dead.count(),
});

/** Keluar menghapus data di perangkat ini, jadi selalu ditanya dulu dan menyebut yang akan hilang. */
export function SignOutRow() {
  const { t } = useTranslation();
  const { db, engine, signOut } = useData();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [counted, setCounted] = useState({ waiting: 0, rejected: 0 });
  const [leaving, setLeaving] = useState(false);
  const { waiting, rejected } = useLiveRows(() => countUnsent(db), [db]) ?? counted;
  const unsent = waiting + rejected;

  async function ask() {
    // Dihitung ulang: hitungan yang ikut data bisa belum termuat, padahal ada yang akan hilang.
    setCounted(await countUnsent(db));
    setOpen(true);
    // Selagi pertanyaannya dibaca, yang belum terkirim dicoba dikirim dan angkanya ikut turun.
    void engine.syncNow();
  }
  async function leave() {
    setLeaving(true);
    await signOut();
    // Rute utama memilih tujuan sendiri: landing di web, selamat datang di aplikasi.
    void navigate('/', { replace: true });
  }

  return (
    <>
      <ActionRow
        icon={LogOut}
        title={t(leaving ? 'settings.account.leaving' : 'settings.account.signOut')}
        chevron={false}
        disabled={leaving}
        onClick={() => void ask()}
      />
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t('settings.account.signOutTitle')}
        description={
          waiting > 0
            ? t('settings.account.pendingWarning', { count: unsent })
            : // Internet tidak menolong yang sudah ditolak: yang perlu dilakukan adalah memeriksanya.
              rejected > 0
              ? t('settings.account.rejectedWarning', { count: rejected })
              : t('settings.account.signOutHint')
        }
        confirmLabel={t(unsent > 0 ? 'settings.account.signOutAnyway' : 'settings.account.signOut')}
        cancelLabel={t('settings.account.cancel')}
        destructive={unsent > 0}
        onConfirm={() => void leave()}
      />
    </>
  );
}

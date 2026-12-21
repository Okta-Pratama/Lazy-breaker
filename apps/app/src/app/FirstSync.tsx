import { Button, EmptyState } from '@lazy-breaker/ui';
import { CloudOff, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from './data/data-context';
import { useSyncStatus } from './data/hooks';

/**
 * Baru masuk di perangkat ini dan profil belum tersinkron. Selama sync berjalan tampil status
 * memuat (bukan layar kosong); offline/gagal → minta internet sekali dengan tombol coba lagi.
 */
export function FirstSync() {
  const { t } = useTranslation();
  const { engine } = useData();
  const status = useSyncStatus();
  if (status.state !== 'offline' && status.state !== 'error') {
    return (
      <div
        role="status"
        aria-busy="true"
        className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-sm text-muted-foreground"
      >
        <LoaderCircle
          aria-hidden="true"
          className="size-6 animate-spin motion-reduce:animate-none"
          strokeWidth={1.75}
        />
        {t('auth.firstSync.loading')}
      </div>
    );
  }
  return (
    <EmptyState
      icon={CloudOff}
      title={t('auth.firstSync.title')}
      description={t('auth.firstSync.description')}
    >
      <Button onClick={() => void engine.syncNow()}>{t('auth.firstSync.retry')}</Button>
    </EmptyState>
  );
}

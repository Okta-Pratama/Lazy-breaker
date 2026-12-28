import { Button, EmptyState } from '@lazy-breaker/ui';
import { CloudOff, LoaderCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from './data/data-context';
import { useSyncStatus } from './data/hooks';

/**
 * Baru masuk di perangkat ini dan datanya belum lengkap. Selama sync berjalan tampil status memuat
 * (bukan layar kosong); offline/gagal → minta internet dengan tombol coba lagi.
 * `onOpenAnyway` = sebagian data sudah ada, jadi pengguna boleh masuk dulu.
 */
export function FirstSync({ onOpenAnyway }: { onOpenAnyway?: () => void }) {
  const { t } = useTranslation();
  const { engine } = useData();
  const status = useSyncStatus();
  if (status.state !== 'offline' && status.state !== 'error') {
    return (
      <div
        role="status"
        aria-busy="true"
        className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <LoaderCircle
          aria-hidden="true"
          className="size-6 animate-spin text-muted-foreground motion-reduce:animate-none"
          strokeWidth={1.75}
        />
        <div>
          <p className="font-medium">{t('auth.firstSync.loading')}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('auth.firstSync.once')}</p>
        </div>
      </div>
    );
  }
  // Server yang menolak bukan salah internet pengguna: menyuruhnya menyambungkan internet percuma.
  const server = status.state === 'error';
  const title = server ? 'auth.firstSync.serverTitle' : 'auth.firstSync.title';
  const description = server ? 'auth.firstSync.serverDescription' : 'auth.firstSync.description';
  const partial = server
    ? 'auth.firstSync.serverPartialDescription'
    : 'auth.firstSync.partialDescription';
  return (
    <EmptyState
      icon={CloudOff}
      title={t(onOpenAnyway ? 'auth.firstSync.partialTitle' : title)}
      description={t(onOpenAnyway ? partial : description)}
    >
      <div className="flex flex-wrap justify-center gap-4">
        <Button size="lg" onClick={() => void engine.syncNow()}>
          {t('auth.firstSync.retry')}
        </Button>
        {onOpenAnyway ? (
          <Button size="lg" variant="outline" onClick={onOpenAnyway}>
            {t('auth.firstSync.openAnyway')}
          </Button>
        ) : null}
      </div>
    </EmptyState>
  );
}

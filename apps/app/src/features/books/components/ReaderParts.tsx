import { Button } from '@lazy-breaker/ui';
import { Loader2, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function ReaderSpinner() {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <Loader2 aria-hidden="true" className="size-8 animate-spin text-primary" />
      <span className="text-sm text-muted-foreground">{t('books.reader.loading')}</span>
    </div>
  );
}

/** Tombol keluar Mode Zen: satu-satunya kontrol yang terlihat selama Zen. */
export function ZenUnlockButton({ onUnlock }: { onUnlock: () => void }) {
  const { t } = useTranslation();
  return (
    <Button
      variant="secondary"
      size="icon"
      className="fixed top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-40 opacity-60 shadow hover:opacity-100"
      aria-label={t('books.reader.unlock')}
      title={t('books.reader.unlock')}
      onClick={onUnlock}
    >
      <Lock aria-hidden="true" strokeWidth={1.75} />
    </Button>
  );
}

/** Tawaran di bawah layar (lanjutkan dari perangkat lain, tandai selesai). */
export function ReaderBanner({
  message,
  confirm,
  dismiss,
  onConfirm,
  onDismiss,
}: {
  message: string;
  confirm: string;
  dismiss: string;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 mx-auto flex w-[min(28rem,calc(100%-2rem))] flex-col gap-3 rounded-xl border bg-background p-4 shadow-lg"
    >
      <p className="text-sm">{message}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onDismiss}>
          {dismiss}
        </Button>
        <Button onClick={onConfirm}>{confirm}</Button>
      </div>
    </div>
  );
}

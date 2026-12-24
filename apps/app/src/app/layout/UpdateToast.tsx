import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useUndoStore } from '@/shared/undo-store';
import { useUpdateStore } from '../update-store';

/** "Versi baru tersedia". Mengalah pada pesan Urungkan yang waktunya terbatas. */
export function UpdateToast() {
  const { t } = useTranslation();
  const apply = useUpdateStore((s) => s.apply);
  const dismiss = useUpdateStore((s) => s.dismiss);
  const undoVisible = useUndoStore((s) => s.current !== null);
  const visible = apply !== null && !undoVisible;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 sm:bottom-6"
    >
      {visible ? (
        <div className="pointer-events-auto flex max-w-md items-center gap-2 rounded-lg border bg-card py-2 pr-2 pl-4 text-sm text-card-foreground shadow-lg">
          <span className="min-w-0">{t('appUpdate.ready')}</span>
          <Button size="sm" variant="ghost" className="shrink-0" onClick={dismiss}>
            {t('appUpdate.later')}
          </Button>
          <Button size="sm" className="shrink-0" onClick={apply}>
            {t('appUpdate.reload')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

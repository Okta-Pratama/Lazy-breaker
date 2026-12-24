import { Button } from '@lazy-breaker/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUndoStore } from '@/shared/undo-store';

const VISIBLE_MS = 8_000;

/** Pesan "… dihapus" dengan tombol Urungkan. Waktunya berhenti selama disentuh atau difokus. */
export function UndoToast() {
  const { t } = useTranslation();
  const current = useUndoStore((s) => s.current);
  const undo = useUndoStore((s) => s.undo);
  const expire = useUndoStore((s) => s.expire);
  const [held, setHeld] = useState(false);
  const id = current?.id;

  useEffect(() => {
    if (id === undefined || held) return;
    const timer = setTimeout(() => expire(id), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, held, expire]);

  return (
    <div
      // aria-live tanpa role="status": wadahnya selalu ada supaya isinya diumumkan saat muncul.
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4 sm:bottom-6"
    >
      {current ? (
        <div
          className="pointer-events-auto flex max-w-md items-center gap-3 rounded-lg bg-primary py-2 pr-2 pl-4 text-sm text-primary-foreground shadow-lg"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <span className="min-w-0 truncate">{current.message}</span>
          <Button
            size="sm"
            variant="secondary"
            className="shrink-0"
            onClick={() => {
              setHeld(false);
              void undo().catch((error: unknown) => console.error('Gagal mengurungkan', error));
            }}
          >
            {t('undo.action')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

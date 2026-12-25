import { Button } from '@lazy-breaker/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUndoStore } from '@/shared/undo-store';

const VISIBLE_MS = 8_000;

/** Pesan singkat di bawah, biasanya dengan Urungkan. Waktunya berhenti selama disentuh atau difokus. */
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
      className="pointer-events-none fixed inset-x-0 bottom-[max(4.75rem+env(safe-area-inset-bottom),var(--save-bar,0px)+0.75rem)] z-50 flex justify-center px-4 sm:bottom-[max(1.5rem,var(--save-bar,0px)+0.75rem)] lg:bottom-6"
    >
      {current ? (
        <div
          className="pointer-events-auto flex min-h-13 max-w-md items-center gap-3 rounded-lg bg-primary py-2 pr-2 pl-4 text-sm text-primary-foreground shadow-lg"
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
        >
          <span className="line-clamp-2 min-w-0 pr-2 wrap-break-word">{current.message}</span>
          {current.undo ? (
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
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

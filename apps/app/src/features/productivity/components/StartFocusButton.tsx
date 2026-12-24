import { Button, type ButtonProps } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTimerStore } from '../lib/timer-store';
import { useRunningSession } from '../lib/use-timer';

/** Membuka lembar mulai sesi dari halaman lain, dengan catatannya sudah terisi. */
export function StartFocusButton({
  note,
  variant,
}: {
  note: string | null;
  variant: ButtonProps['variant'];
}) {
  const { t } = useTranslation();
  const running = useRunningSession();
  const requestStart = useTimerStore((s) => s.requestStart);
  // Sesi yang berjalan sudah punya barnya sendiri di atas halaman.
  if (running !== null) return null;
  return (
    <Button
      size="lg"
      variant={variant}
      onClick={() =>
        requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false, note })
      }
    >
      <Play className="size-4 fill-current" aria-hidden="true" strokeWidth={1.75} />
      {t('focus.timer.startFree')}
    </Button>
  );
}

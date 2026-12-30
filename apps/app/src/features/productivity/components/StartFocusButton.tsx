import { Button } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTimerStore } from '../lib/timer-store';
import { useRunningSession } from '../lib/use-timer';

/** Membuka lembar mulai sesi dari halaman lain. */
export function StartFocusButton() {
  const { t } = useTranslation();
  const running = useRunningSession();
  const requestStart = useTimerStore((s) => s.requestStart);
  // Sesi yang berjalan sudah punya barnya sendiri di atas halaman.
  if (running !== null) return null;
  return (
    <Button
      size="lg"
      onClick={() =>
        requestStart({ cardId: null, activityTypeId: null, spaceId: null, immediate: false })
      }
    >
      <Play className="size-4 fill-current" aria-hidden="true" strokeWidth={1.75} />
      {t('focus.timer.startFree')}
    </Button>
  );
}

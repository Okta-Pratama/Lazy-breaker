import type { RowOf } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTimerStore } from '../lib/timer-store';

/** ▶ di baris tugas: timernya langsung jalan, atau jenisnya ditanyakan dulu bila belum ada. */
export function StartCardButton({ card }: { card: RowOf<'cards'> }) {
  const { t } = useTranslation();
  const requestStart = useTimerStore((s) => s.requestStart);
  return (
    <Button
      variant="ghost"
      size="icon"
      className="z-10 -my-2 -mr-3 text-muted-foreground"
      aria-label={t('focus.timer.startCard', { title: card.title })}
      onClick={() =>
        requestStart({
          cardId: card.id,
          activityTypeId: card.activity_type_id,
          spaceId: card.space_id,
          immediate: card.activity_type_id !== null,
        })
      }
    >
      <Play aria-hidden="true" className="size-4" strokeWidth={1.75} />
    </Button>
  );
}

import type { SpaceEvent } from '@lazy-breaker/db';
import { Button } from '@lazy-breaker/ui';
import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useActiveSpaceStore } from '../lib/active-space-store';
import { useMySpaces } from '../lib/hooks';

/**
 * Pemberitahuan saat sync mendeteksi bergabung/dikeluarkan dari ruang (11-fitur-tim §6).
 * Nama ruang diingat lebih dulu karena saat "removed" barisnya sudah dihapus dari perangkat.
 */
export function SpaceEventsHost() {
  const { t } = useTranslation();
  const { engine } = useData();
  const spaces = useMySpaces();
  const names = useRef(new Map<string, string>());
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    for (const s of spaces ?? []) names.current.set(s.space.id, s.space.name);
  }, [spaces]);

  useEffect(
    () =>
      engine.subscribeSpaceEvents((e: SpaceEvent) => {
        const name = names.current.get(e.spaceId) ?? t('spaces.events.unknownSpace');
        if (e.type === 'joined') {
          setMessage(t('spaces.events.joined', { name }));
          return;
        }
        const store = useActiveSpaceStore.getState();
        if (store.activeSpaceId === e.spaceId) store.setActiveSpace(null);
        setMessage(
          e.droppedChanges > 0
            ? t('spaces.events.removedDropped', { name, count: e.droppedChanges })
            : t('spaces.events.removed', { name }),
        );
      }),
    [engine, t],
  );

  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-start gap-2 rounded-xl border bg-background p-3 text-sm shadow-lg md:bottom-6"
    >
      <p className="flex-1">{message}</p>
      <Button
        variant="ghost"
        size="icon"
        className="-my-1 size-8"
        aria-label={t('spaces.events.dismiss')}
        onClick={() => setMessage(null)}
      >
        <X aria-hidden="true" strokeWidth={1.75} />
      </Button>
    </div>
  );
}

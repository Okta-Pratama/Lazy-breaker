import { Button } from '@lazy-breaker/ui';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { MoneyDrafts } from '@/features/finance';
import type { ThreadEntry } from '../lib/thread';
import { DraftResult } from './DraftResult';

type DraftEntry = Extract<ThreadEntry, { kind: 'draft' }>;

/** Percakapan: pesanku di kanan, jawaban Asisten langsung di latar halaman. */
export function Thread({
  entries,
  thinking,
  money,
  onPatch,
  onRetry,
}: {
  entries: readonly ThreadEntry[];
  thinking: boolean;
  money: MoneyDrafts;
  onPatch: (id: number, patch: Partial<DraftEntry>) => void;
  onRetry: (text: string, photo: string | null) => void;
}) {
  const { t } = useTranslation();
  const end = useRef<HTMLDivElement>(null);
  const count = entries.length;
  useEffect(() => {
    if (count > 0) end.current?.scrollIntoView({ block: 'end' });
  }, [count, thinking]);

  return (
    <div role="log" aria-label={t('assistant.thread')} className="flex flex-col gap-5">
      {entries.map((entry, i) => {
        switch (entry.kind) {
          case 'me': {
            const next = entries[i + 1];
            // Di PC fotonya sudah tampil di samping hasilnya.
            const beside = next?.kind === 'draft' && next.photo === entry.photo;
            return (
              <div
                key={entry.id}
                className="max-w-[80%] self-end rounded-lg rounded-br-sm bg-sky-soft p-1.5 max-sm:max-w-[86%]"
              >
                {entry.photo ? (
                  <img
                    src={entry.photo}
                    alt={t('assistant.photo.alt')}
                    className={`h-40 w-30 rounded-md object-cover object-top ${beside ? 'lg:hidden' : ''}`}
                  />
                ) : null}
                {entry.text ? (
                  <p className="px-2.5 py-1 wrap-break-word whitespace-pre-wrap">{entry.text}</p>
                ) : beside ? (
                  <p className="hidden px-2.5 py-1 lg:block">{t('assistant.photo.sent')}</p>
                ) : null}
              </div>
            );
          }
          case 'draft':
            return (
              <DraftResult
                key={entry.id}
                entry={entry}
                money={money}
                onPatch={(patch) => onPatch(entry.id, patch)}
              />
            );
          case 'ask':
            return (
              <p key={entry.id} className="max-w-[60ch] wrap-break-word">
                {entry.reply.question}
              </p>
            );
          case 'say': {
            const { retry } = entry;
            return (
              <div key={entry.id} className="max-w-[60ch]">
                <p>{t(`assistant.say.${entry.key}`)}</p>
                {retry && i === entries.length - 1 ? (
                  <Button
                    variant="outline"
                    className="mt-3"
                    onClick={() => onRetry(retry.text, retry.photo)}
                  >
                    {t('assistant.retry')}
                  </Button>
                ) : null}
              </div>
            );
          }
        }
      })}
      {thinking ? (
        <p className="text-muted-foreground motion-safe:animate-pulse">{t('assistant.thinking')}</p>
      ) : null}
      {/* Kolom tulis menutupi bagian bawah layar, jadi berhentinya sedikit di atasnya. */}
      <div ref={end} className="scroll-mb-44 sm:scroll-mb-28" />
    </div>
  );
}

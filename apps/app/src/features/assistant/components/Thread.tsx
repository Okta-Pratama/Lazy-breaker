import { Button } from '@lazy-breaker/ui';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { MoneyDrafts } from '@/features/finance';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import type { EntryOf, SayPage, ThreadEntry } from '../lib/thread';
import type { PlanStore } from '../lib/use-plans';
import { DraftResult } from './DraftResult';
import { PlanResult } from './PlanResult';

const BACK: BackState = { back: '/assistant' };
const PAGES: Readonly<Record<SayPage, string>> = {
  tasks: '/focus?view=boards',
  schedule: '/focus',
  alarms: '/guard',
  finance: '/finance',
};

/** Percakapan: pesanku di kanan, jawaban Asisten langsung di latar halaman. */
export function Thread({
  entries,
  thinking,
  money,
  plans,
  example,
  onPatch,
  onPatchPlans,
  onAnswer,
  onRetry,
}: {
  entries: readonly ThreadEntry[];
  thinking: boolean;
  money: MoneyDrafts;
  plans: PlanStore;
  /** Kalimat singkat yang tidak memakai jatah. */
  example: string;
  onPatch: (id: number, patch: Partial<EntryOf<'draft'>>) => void;
  onPatchPlans: (id: number, patch: Partial<EntryOf<'plans'>>) => void;
  /** Pilihan jawaban diketuk. */
  onAnswer: (text: string, label: string) => void;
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
          case 'plans':
            return (
              <PlanResult
                key={entry.id}
                entry={entry}
                plans={plans}
                onPatch={(patch) => onPatchPlans(entry.id, patch)}
              />
            );
          case 'ask':
            return (
              <div key={entry.id} className="max-w-[60ch]">
                <p className="wrap-break-word">{entry.question}</p>
                {/* Setelah dijawab pilihannya hilang: mengetuknya lagi hanya menggandakan catatan. */}
                {entry.options.length > 0 && i === entries.length - 1 && !thinking ? (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {entry.options.map(({ label, text }) => (
                      <Button
                        key={label}
                        variant="outline"
                        className="h-auto min-h-11 min-w-28 py-2 whitespace-normal tabular-nums max-sm:flex-1"
                        onClick={() => onAnswer(text, label)}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          case 'say': {
            const { retry, page } = entry;
            const refused = entry.key === 'cannotDelete' || entry.key === 'cannotChange';
            return (
              <div key={entry.id} className="max-w-[60ch]">
                <p>
                  {t(`assistant.say.${entry.key}${refused && page ? 'On' : ''}`, {
                    example,
                    page: page ? t(`assistant.page.${page}`) : '',
                  })}
                </p>
                {page ? (
                  <Button asChild variant="outline" className="mt-3">
                    <Link to={PAGES[page]} state={BACK}>
                      {t('assistant.openPage', { page: t(`assistant.page.${page}`) })}
                    </Link>
                  </Button>
                ) : null}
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

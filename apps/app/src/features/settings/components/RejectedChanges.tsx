import { discardDead, retryDead } from '@lazy-breaker/db';
import { Button, ConfirmDialog, ListRow, Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { formatRelative } from '../lib/format-relative';
import type { Rejected } from '../lib/rejected';

/** Perubahan yang tidak diterima server: apa, kenapa, lalu dicoba lagi atau dibuang (09 §8). */
export function RejectedChanges({ items }: { items: Rejected[] }) {
  const { t, i18n } = useTranslation();
  const { db, engine } = useData();
  const [discarding, setDiscarding] = useState<Rejected | null>(null);
  const nameOf = ({ kind, name }: Rejected) =>
    name ? t('sync.named', { kind: t(`sync.kinds.${kind}`), name }) : t(`sync.kinds.${kind}`);
  const act = async (action: Promise<void>) => {
    await action;
    void engine.syncNow();
  };

  return (
    <Section id="data-rejected" title={t('sync.rejectedTitle')}>
      <ul className="divide-y border-t" aria-labelledby="data-rejected">
        {items.map((item) => {
          const title = nameOf(item);
          const seq = item.entry.seq ?? -1;
          return (
            <ListRow
              key={seq}
              title={<span className="wrap-break-word">{title}</span>}
              note={`${t(`sync.reasons.${item.reason}`)} ${t('sync.rejectedAt', {
                when: formatRelative(item.entry.failedAt, i18n.language, t),
              })}`}
            >
              <div className="mt-2 flex flex-wrap gap-4">
                <Button
                  variant="outline"
                  aria-label={t('sync.retryNamed', { name: title })}
                  onClick={() => void act(retryDead(db, seq, Date.now()))}
                >
                  {t('sync.retry')}
                </Button>
                <Button
                  variant="ghost"
                  className="text-destructive"
                  aria-label={t('sync.discardNamed', { name: title })}
                  onClick={() => setDiscarding(item)}
                >
                  {t('sync.discard')}
                </Button>
              </div>
            </ListRow>
          );
        })}
      </ul>
      <ConfirmDialog
        open={discarding !== null}
        onOpenChange={(open) => (open ? undefined : setDiscarding(null))}
        title={t('sync.discardTitle')}
        description={discarding ? t('sync.discardBody', { name: nameOf(discarding) }) : null}
        confirmLabel={t('sync.discard')}
        cancelLabel={t('settings.account.cancel')}
        destructive
        onConfirm={() => {
          if (discarding) void act(discardDead(db, discarding.entry.seq ?? -1));
        }}
      />
    </Section>
  );
}

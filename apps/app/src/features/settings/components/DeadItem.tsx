import type { DeadEntry } from '@lazy-breaker/db';
import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatRelative } from '../lib/format-relative';

export function DeadItem({
  entry,
  onRetry,
  onDiscard,
}: {
  entry: DeadEntry;
  onRetry: () => Promise<void>;
  onDiscard: () => Promise<void>;
}) {
  const { t, i18n } = useTranslation();
  return (
    <li className="flex flex-col gap-2 py-3">
      <p className="text-sm">{t(deadMessageKey(entry.code))}</p>
      <p className="text-xs text-muted-foreground">
        {t('sync.deadMeta', {
          when: formatRelative(entry.failedAt, i18n.language),
          code: entry.code,
        })}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => void onRetry()}>
          {t('sync.retry')}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => void onDiscard()}>
          {t('sync.discard')}
        </Button>
      </div>
    </li>
  );
}

/** Pesan yang menjelaskan penyebab tanpa menyalahkan pengguna (09 §8). */
function deadMessageKey(code: string): string {
  if (code === '42501') return 'sync.dead.forbidden';
  if (code.startsWith('23') || code.startsWith('22')) return 'sync.dead.invalid';
  if (code === 'PGRST116') return 'sync.dead.notFound';
  return 'sync.dead.other';
}

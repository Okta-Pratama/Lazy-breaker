import {
  discardDead,
  retryDead,
  useLiveRows,
  type DeadEntry,
  type SyncState,
} from '@lazy-breaker/db';
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@lazy-breaker/ui';
import { CloudCheck, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import { Page } from '@/shared/Page';

/** Pengaturan › Sinkronisasi: status, waktu sync terakhir, antrean, dan perubahan yang ditolak. */
export function Component() {
  const { t, i18n } = useTranslation();
  const { db, engine } = useData();
  const status = useSyncStatus();
  const pending = useLiveRows(() => db.outbox.count(), [db]) ?? 0;
  const dead = useLiveRows(() => db.outbox_dead.toArray(), [db]) ?? [];

  const stateLabel = (state: SyncState) =>
    state === 'idle' && !status.lastSyncedAt ? t('sync.state.never') : t(`sync.state.${state}`);

  return (
    <Page title={t('sync.title')}>
      <div className="flex max-w-2xl flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{t('sync.statusTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-lg font-semibold" aria-live="polite">
              {stateLabel(status.state)}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">{t('sync.lastSynced')}</dt>
              <dd className="tabular-nums">
                {status.lastSyncedAt
                  ? formatRelative(status.lastSyncedAt, i18n.language)
                  : t('sync.neverShort')}
              </dd>
              <dt className="text-muted-foreground">{t('sync.pendingLabel')}</dt>
              <dd className="tabular-nums">{t('sync.pending', { count: pending })}</dd>
            </dl>
            <Button
              className="self-start"
              onClick={() => void engine.syncNow()}
              disabled={status.state === 'syncing'}
            >
              <RefreshCw aria-hidden="true" strokeWidth={1.75} />
              {t('sync.syncNow')}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('sync.deadTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            {dead.length === 0 ? (
              <EmptyState
                icon={CloudCheck}
                title={t('sync.deadEmptyTitle')}
                description={t('sync.deadEmptyDescription')}
                className="py-4"
              />
            ) : (
              <ul aria-label={t('sync.deadListLabel')} className="flex flex-col divide-y">
                {dead.map((entry) => (
                  <DeadItem
                    key={entry.seq}
                    entry={entry}
                    onRetry={async () => {
                      await retryDead(db, entry.seq ?? -1, Date.now());
                      void engine.syncNow();
                    }}
                    onDiscard={async () => {
                      await discardDead(db, entry.seq ?? -1);
                      void engine.syncNow();
                    }}
                  />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}

function DeadItem({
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

function formatRelative(iso: string, locale: string): string {
  const seconds = Math.round((Date.parse(iso) - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), 'hour');
  return rtf.format(Math.round(seconds / 86400), 'day');
}

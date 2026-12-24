import { discardDead, retryDead, useLiveRows, type SyncState } from '@lazy-breaker/db';
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@lazy-breaker/ui';
import { CloudCheck, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useSyncStatus } from '@/app/data/hooks';
import { Page } from '@/shared/Page';
import { DeadItem } from '../components/DeadItem';
import { ExportSection } from '../components/ExportSection';
import { formatRelative } from '../lib/format-relative';

/** Pengaturan › Data dan sinkron: status, antrean, perubahan yang ditolak, dan salinan data. */
export function Component() {
  const { t, i18n } = useTranslation();
  const { db, engine } = useData();
  const status = useSyncStatus();
  const pending = useLiveRows(() => db.outbox.count(), [db]) ?? 0;
  const dead = useLiveRows(() => db.outbox_dead.toArray(), [db]) ?? [];

  const stateLabel = (state: SyncState) =>
    state === 'idle' && !status.lastSyncedAt ? t('sync.state.never') : t(`sync.state.${state}`);

  return (
    <Page title={t('sync.title')} backTo="/settings">
      <div className="flex max-w-2xl flex-col gap-4">
        <Card>
          <CardHeader>
            <CardTitle>{t('sync.statusTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-base font-semibold" aria-live="polite">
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

        <ExportSection />
      </div>
    </Page>
  );
}

import { toLocalDay } from '@lazy-breaker/core';
import { Button, ListRow } from '@lazy-breaker/ui';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useWhiteboardSaver } from '@/features/workspace';
import { buildAccountExport } from '../lib/export-account';

type Outcome =
  { kind: 'saved' | 'shared'; file: string; missing: string[] } | { kind: 'failed' } | null;

/** Salinan semua data milik sendiri dalam satu berkas. */
export function ExportRow() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const profile = useProfile();
  const { fileExport, kind } = usePlatform();
  const saver = useWhiteboardSaver();
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  async function run() {
    if (!session || !saver) return;
    setBusy(true);
    setOutcome(null);
    try {
      const now = new Date();
      const result = await buildAccountExport(db, session, (id) => saver.load(id), now);
      const file = `lazybreaker-data-${toLocalDay(now, profile?.timezone ?? 'UTC')}.json`;
      const saved = await fileExport.save({
        name: file,
        mimeType: 'application/json',
        data: new Blob([JSON.stringify(result.content, null, 2)], { type: 'application/json' }),
      });
      if (saved !== 'cancelled') setOutcome({ kind: saved, file, missing: result.missing });
    } catch (error) {
      console.error('Ekspor data gagal', error);
      setOutcome({ kind: 'failed' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ListRow
      align="center"
      title={t('account.export.title')}
      note={t('account.export.description')}
      trailing={
        <Button variant="outline" disabled={busy || !saver} onClick={() => void run()}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          {t(busy ? 'account.export.busy' : 'account.export.action')}
        </Button>
      }
    >
      {outcome ? (
        <div className="mt-2 text-sm">
          {outcome.kind === 'failed' ? (
            <p role="alert" className="text-destructive">
              {t('account.export.failed')}
            </p>
          ) : (
            <div role="status">
              <p>
                {t(
                  outcome.kind === 'shared'
                    ? 'account.export.shared'
                    : kind === 'web'
                      ? 'account.export.downloaded'
                      : 'account.export.saved',
                )}
              </p>
              <p className="font-medium wrap-anywhere">{outcome.file}</p>
              {outcome.missing.length > 0 ? (
                <p className="mt-2 text-muted-foreground">
                  {t('account.export.missing', { titles: outcome.missing.join(', ') })}
                </p>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </ListRow>
  );
}

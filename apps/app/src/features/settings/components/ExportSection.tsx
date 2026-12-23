import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lazy-breaker/ui';
import { Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { usePlatform } from '@/app/use-platform';
import { useWhiteboardSaver } from '@/features/workspace';
import { buildAccountExport } from '../lib/export-account';

export function ExportSection() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const { fileExport } = usePlatform();
  const saver = useWhiteboardSaver();
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  const [missing, setMissing] = useState<string[]>([]);

  async function run() {
    if (!session || !saver) return;
    setState('busy');
    try {
      const now = new Date();
      const result = await buildAccountExport(db, session, (id) => saver.load(id), now);
      setMissing(result.missing);
      const outcome = await fileExport.save({
        name: `lazybreaker-data-${now.toISOString().slice(0, 10)}.json`,
        mimeType: 'application/json',
        data: new Blob([JSON.stringify(result.content, null, 2)], { type: 'application/json' }),
      });
      setState(outcome === 'cancelled' ? 'idle' : 'done');
    } catch (error) {
      console.error('Ekspor data gagal', error);
      setState('failed');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.export.title')}</CardTitle>
        <CardDescription>{t('account.export.description')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button
          variant="outline"
          className="self-start"
          disabled={state === 'busy' || !saver}
          onClick={() => void run()}
        >
          <Download aria-hidden="true" strokeWidth={1.75} />
          {t(state === 'busy' ? 'account.export.busy' : 'account.export.action')}
        </Button>
        {state === 'done' ? (
          <p role="status" className="text-sm font-medium">
            {t('account.export.done')}
          </p>
        ) : null}
        {state === 'done' && missing.length > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('account.export.missing', { titles: missing.join(', ') })}
          </p>
        ) : null}
        {state === 'failed' ? (
          <p role="alert" className="text-sm text-destructive">
            {t('account.export.failed')}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

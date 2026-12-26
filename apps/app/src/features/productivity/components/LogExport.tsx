import { sessionsToCsv } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { useUndoStore } from '@/shared/undo-store';
import { csvBlob } from '../lib/stats-format';
import type { Stats } from '../lib/use-stats';

const COLUMNS = [
  'date',
  'start',
  'end',
  'type',
  'source',
  'active',
  'paused',
  'note',
  'rating',
] as const;

/** Semua catatan waktu dalam satu berkas, untuk yang mau mengolahnya sendiri. */
export function LogExport({ stats }: { stats: Stats }) {
  const { t } = useTranslation();
  const platform = usePlatform();
  const show = useUndoStore((s) => s.show);

  const save = async () => {
    const name = `${t('focus.stats.exportFile')}-${stats.today}.csv`;
    const csv = sessionsToCsv(
      stats.sessions,
      stats.types,
      stats.options,
      COLUMNS.map((column) => t(`focus.stats.csv.${column}`)),
      (source) => t(`focus.stats.sources.${source}`),
    );
    try {
      // Android: lembar bagikan (WebView tidak bisa mengunduh blob); Windows: dialog simpan.
      const result = await platform.fileExport.save({
        name,
        mimeType: 'text/csv',
        data: csvBlob(csv),
      });
      if (result === 'saved') show({ message: t('undo.saved', { name }) });
    } catch (error) {
      console.error('Catatan waktu gagal diunduh', error);
      show({ message: t('focus.stats.exportFailed') });
    }
  };

  return (
    <div>
      <Button variant="outline" onClick={() => void save()}>
        <Download aria-hidden="true" strokeWidth={1.75} />
        {t('focus.stats.export')}
      </Button>
      <p className="mt-2 text-sm text-muted-foreground">{t('focus.stats.exportHint')}</p>
    </div>
  );
}

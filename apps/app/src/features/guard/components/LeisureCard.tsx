import { Card, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { QuotaSummary } from '../lib/summary';

/** Sisa Waktu Santai di atas halaman Penjaga; ketukannya membuka penjelasan dan statistik. */
export function LeisureCard({ summary, locked }: { summary: QuotaSummary; locked: boolean }) {
  const { t } = useTranslation();
  const { granted, used, remaining, rows } = summary;
  const known = rows.length > 0 || used > 0;
  const ratio = granted > 0 ? Math.min(1, used / granted) : 1;
  return (
    <Card className="relative px-5 py-4 hover:bg-secondary/40">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-muted-foreground">
          <Link to="/guard/stats" className={ROW_LINK_CLASS}>
            {t('guard.leisure.title')}
          </Link>
        </h2>
        {known ? (
          <p className="text-sm text-muted-foreground tabular-nums">
            {t('guard.leisure.used', { used, granted })}
          </p>
        ) : null}
      </div>
      {known ? (
        <>
          <p className="mt-0.5 text-2xl leading-tight font-semibold tabular-nums">
            {t('guard.leisure.minutes', { count: remaining })}
          </p>
          <div aria-hidden="true" className="mt-3 h-1.5 overflow-hidden rounded-xs bg-secondary">
            <div className="h-full bg-primary" style={{ width: `${String(ratio * 100)}%` }} />
          </div>
        </>
      ) : (
        <p className="mt-1">{t('guard.leisure.none')}</p>
      )}
      {locked ? <p className="mt-3 text-sm font-medium">{t('guard.leisure.locked')}</p> : null}
    </Card>
  );
}

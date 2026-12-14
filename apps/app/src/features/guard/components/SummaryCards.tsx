import type { Occurrence } from '@lazy-breaker/core';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@lazy-breaker/ui';
import { Lock, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { QuotaRow, QuotaSummary } from '../lib/summary';
import { QuotaRing } from './QuotaRing';

export function QuotaCard({ summary }: { summary: QuotaSummary }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('guard.summary.quotaTitle')}</CardTitle>
        <CardDescription>{t('guard.summary.quotaHint')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <QuotaRing remaining={summary.remaining} granted={summary.granted} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p className="text-sm">
            {t('guard.summary.used', { used: summary.used, granted: summary.granted })}
          </p>
          <WhyQuota rows={summary.rows} />
        </div>
      </CardContent>
    </Card>
  );
}

/** "Kenapa kuotaku segini?": setiap baris ledger dengan penjelasan singkat (04 §2). */
export function WhyQuota({ rows }: { rows: QuotaRow[] }) {
  const { t } = useTranslation();
  return (
    <details className="group rounded-md border px-3 py-2">
      <summary className="cursor-pointer text-sm font-medium select-none">
        {t('guard.why.title')}
      </summary>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t('guard.why.empty')}</p>
      ) : (
        <ul className="mt-2 flex flex-col divide-y text-sm">
          {rows.map((row) => (
            <li key={row.reason} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p>{t(`guard.why.reasons.${row.reason}`, { defaultValue: row.reason })}</p>
                {row.reason === 'base' && typeof row.note?.multiplier === 'number' ? (
                  <p className="text-xs text-muted-foreground">
                    {typeof row.note.ratio === 'number'
                      ? t('guard.why.baseNote', {
                          percent: Math.round(row.note.ratio * 100),
                          multiplier: row.note.multiplier,
                        })
                      : t('guard.why.baseFirstWeek')}
                  </p>
                ) : null}
              </div>
              <span
                className={
                  row.delta < 0
                    ? 'shrink-0 font-medium text-destructive tabular-nums'
                    : 'shrink-0 font-medium tabular-nums'
                }
              >
                {t('guard.why.minutes', {
                  value:
                    row.delta > 0 && row.reason !== 'base' ? `+${String(row.delta)}` : row.delta,
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

export function LazyLockCard({
  enabled,
  checkTime,
  required,
  progress,
  active,
}: {
  enabled: boolean;
  checkTime: string;
  required: number;
  progress: number;
  active: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <CardTitle>{t('guard.lazyLock.title')}</CardTitle>
          <CardDescription>
            {enabled
              ? t('guard.lazyLock.rule', { time: checkTime, required })
              : t('guard.lazyLock.off')}
          </CardDescription>
        </div>
        {enabled ? (
          <Badge variant={active ? 'default' : 'secondary'}>
            {active ? t('guard.lazyLock.active') : t('guard.lazyLock.safe')}
          </Badge>
        ) : null}
      </CardHeader>
      {enabled ? (
        <CardContent className="flex items-center gap-2 text-sm">
          <ShieldAlert aria-hidden="true" className="size-4 text-muted-foreground" />
          {t('guard.lazyLock.progress', { progress, required })}
        </CardContent>
      ) : null}
    </Card>
  );
}

export function NextLockCard({ next, locale }: { next: Occurrence | null; locale: string }) {
  const { t } = useTranslation();
  const fmt = (d: Date) =>
    d.toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('guard.nextLock.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex items-start gap-3 text-sm">
        <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        {next ? (
          <div>
            <p className="font-medium">{next.title}</p>
            <p className="text-muted-foreground">
              {t(`guard.nextLock.${next.guardMode === 'strict' ? 'strict' : 'focus'}`, {
                start: fmt(next.start),
                end: fmt(next.end),
              })}
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground">{t('guard.nextLock.none')}</p>
        )}
      </CardContent>
    </Card>
  );
}

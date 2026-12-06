import type { DailyScore } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';

/** Skor harian + rincian komponen yang berlaku (05 §5: layar skor selalu menampilkan rincian). */
export function ScoreBreakdown({ score }: { score: DailyScore }) {
  const { t } = useTranslation();
  return (
    <div>
      <p className="flex items-baseline gap-2">
        <span className="text-4xl font-bold tabular-nums">{score.score ?? '–'}</span>
        <span className="text-sm text-muted-foreground">
          {score.score === null ? t('focus.stats.scoreNone') : '/ 100'}
        </span>
      </p>
      {score.components.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-2" aria-label={t('focus.stats.scoreDetails')}>
          {score.components.map((c) => (
            <li key={c.key} className="text-sm">
              <div className="flex justify-between gap-2">
                <span>{t(`focus.stats.components.${c.key}`)}</span>
                <span className="tabular-nums text-muted-foreground">
                  {t('focus.stats.points', {
                    points: Math.round(c.points * 10) / 10,
                    max: c.maxPoints,
                  })}
                </span>
              </div>
              <div
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${c.ratio * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-3 text-xs text-muted-foreground">{t('focus.stats.scoreHint')}</p>
    </div>
  );
}

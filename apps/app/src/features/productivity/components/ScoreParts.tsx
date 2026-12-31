import { scoreShares, type ScoreInput, type ScoreKey } from '@lazy-breaker/core';
import { ListRow, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Stats } from '../lib/use-stats';

/** Berapa jadwal atau sholat hari ini yang belum ditandai; menandainya menaikkan skor. */
function unmarked(key: ScoreKey, input: ScoreInput): number {
  if (key !== 'mandatoryEvents' && key !== 'prayers') return 0;
  const marked = input[key];
  return marked ? Math.max(0, (marked.total ?? 5) - marked.done - marked.late) : 0;
}

/**
 * Skor hari ini dan bagian-bagiannya (05 §5: skor selalu disertai rinciannya). Angka tiap bagian
 * berjumlah tepat skornya, jadi bisa ditelusuri dari mana asalnya.
 */
export function ScoreParts({ stats }: { stats: Stats }) {
  const { t } = useTranslation();
  const { score, scoreInput, averageScore } = stats;
  return (
    <Section
      id="focus-score"
      title={t('focus.stats.scoreTitle')}
      action={
        score.score === null || averageScore === null ? null : (
          <span className="text-sm text-muted-foreground tabular-nums">
            {t('focus.stats.averageScore', { score: averageScore })}
          </span>
        )
      }
    >
      {score.score === null ? (
        <p className="text-sm text-muted-foreground">{t('focus.stats.scoreNone')}</p>
      ) : (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[2.5rem] leading-tight font-semibold tracking-tight tabular-nums">
              {score.score}
            </span>
            <span className="text-sm text-muted-foreground">{t('focus.stats.outOf')}</span>
          </p>
          <ul aria-label={t('focus.stats.scoreDetails')} className="mt-1 divide-y text-sm">
            {scoreShares(score).map(({ key, earned, of }) => {
              const left = unmarked(key, scoreInput);
              return (
                <ListRow
                  key={key}
                  column
                  title={t(`focus.stats.components.${key}`)}
                  note={
                    left > 0 ? (
                      <>
                        {t('focus.stats.unmarked', { count: left })}{' '}
                        <Link
                          to="/"
                          className="font-medium text-sky underline-offset-4 hover:underline"
                        >
                          {t('focus.stats.mark')}
                        </Link>
                      </>
                    ) : null
                  }
                  trailing={
                    <span className="text-foreground">
                      {t('focus.stats.points', { earned, of })}
                    </span>
                  }
                />
              );
            })}
          </ul>
        </>
      )}
    </Section>
  );
}

import { scoreShares, type ScoreInput, type ScoreKey } from '@lazy-breaker/core';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutes } from '@/shared/format-minutes';
import { Gauge } from '@/shared/Ruler';
import type { Stats } from '../lib/use-stats';

/** Kejadian di balik satu bagian skor: "0 dari 1 ditandai selesai". */
function factOf(key: ScoreKey, input: ScoreInput, t: TFunction): string | null {
  const { productive, mandatoryEvents, prayers, leisure } = input;
  const tally = (marked: { done: number; late: number; total?: number }) =>
    [
      t('focus.stats.facts.marked', { done: marked.done, count: marked.total ?? 5 }),
      marked.late > 0 ? t('focus.stats.facts.late', { count: marked.late }) : null,
    ]
      .filter(Boolean)
      .join(', ');
  switch (key) {
    case 'productive':
      return productive
        ? t('focus.stats.facts.productive', {
            done: formatMinutes(productive.weightedMinutes, t),
            target: formatMinutes(productive.targetMinutes, t),
          })
        : null;
    case 'mandatoryEvents':
      return mandatoryEvents ? tally(mandatoryEvents) : null;
    case 'prayers':
      return prayers ? tally(prayers) : null;
    case 'wakeOnTime':
      return t(input.wakeOnTime ? 'focus.stats.facts.woke' : 'focus.stats.facts.overslept');
    case 'leisure':
      return leisure
        ? t('focus.stats.facts.leisure', {
            used: formatMinutes(leisure.usedMinutes, t),
            granted: formatMinutes(leisure.grantedMinutes, t),
          })
        : null;
    case 'sleepOnTime':
      return null;
  }
}

/** Yang bisa dinaikkan dengan menandai jadwalnya. */
function unmarked(key: ScoreKey, input: ScoreInput): boolean {
  const marked = key === 'mandatoryEvents' ? input.mandatoryEvents : input.prayers;
  if ((key !== 'mandatoryEvents' && key !== 'prayers') || !marked) return false;
  return marked.done + marked.late < (marked.total ?? 5);
}

/**
 * Skor hari ini dan bagian-bagiannya (05 §5: skor selalu disertai rinciannya). Angka tiap bagian
 * berjumlah tepat skornya, jadi bisa ditelusuri dari mana asalnya.
 */
export function ScoreParts({
  stats,
  onToday = false,
}: {
  stats: Stats;
  /** Sudah di Hari Ini, tempat menandai jadwalnya. */
  onToday?: boolean;
}) {
  const { t } = useTranslation();
  const { score, scoreInput, averageScore } = stats;
  if (score.score === null) {
    return <p className="text-sm text-muted-foreground">{t('focus.stats.scoreNone')}</p>;
  }
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl leading-tight font-semibold tabular-nums">{score.score}</span>
        <span className="text-sm text-muted-foreground">{t('focus.stats.outOf')}</span>
      </p>
      {averageScore === null ? null : (
        <p className="text-sm text-muted-foreground">
          {t('focus.stats.averageScore', { score: averageScore })}
        </p>
      )}
      <ul aria-label={t('focus.stats.scoreDetails')} className="mt-4 divide-y border-y">
        {scoreShares(score).map(({ key, earned, of }) => (
          <li key={key} className="py-1">
            <Gauge
              label={t(`focus.stats.components.${key}`)}
              text={t('focus.stats.points', { earned, of })}
              value={earned}
              limit={of}
            >
              <p>
                {factOf(key, scoreInput, t)}
                {!onToday && unmarked(key, scoreInput) ? (
                  <>
                    {'. '}
                    <Link
                      to="/"
                      className="font-medium text-foreground underline underline-offset-4"
                    >
                      {t('focus.stats.mark')}
                    </Link>
                  </>
                ) : null}
              </p>
            </Gauge>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">{t('focus.stats.scoreHint')}</p>
    </div>
  );
}

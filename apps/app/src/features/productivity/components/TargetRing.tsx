import { formatMinutes } from '@/shared/format-minutes';
import { useTranslation } from 'react-i18next';

interface TargetRingProps {
  /** Menit berbobot hari ini. */
  minutes: number;
  targetMinutes: number;
}

const SIZE = 132;
const STROKE = 11;

/** Cincin target harian (05 §6). Lebih dari target tetap penuh; angkanya yang bercerita. */
export function TargetRing({ minutes, targetMinutes }: TargetRingProps) {
  const { t } = useTranslation();
  const radius = (SIZE - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = targetMinutes > 0 ? Math.min(1, minutes / targetMinutes) : 0;
  const done = Math.floor(minutes);
  return (
    <div
      role="img"
      aria-label={t('focus.stats.ringLabel', { done, target: targetMinutes })}
      className="relative shrink-0"
      style={{ width: SIZE, height: SIZE }}
    >
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={radius}
          fill="none"
          strokeWidth={STROKE}
          className="stroke-secondary"
        />
        {ratio > 0 ? (
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={radius}
            fill="none"
            strokeWidth={STROKE}
            strokeLinecap="round"
            strokeDasharray={`${ratio * circumference} ${circumference}`}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            className="stroke-primary transition-[stroke-dasharray] duration-500"
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold tabular-nums">{done}</span>
        <span className="text-xs text-muted-foreground">
          {t('focus.stats.ringUnit', { target: formatMinutes(targetMinutes, t) })}
        </span>
      </div>
    </div>
  );
}

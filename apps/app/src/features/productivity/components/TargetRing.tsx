import { formatMinutes } from '@/shared/format-minutes';
import { cn } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

interface TargetRingProps {
  /** Menit berbobot hari ini. */
  minutes: number;
  targetMinutes: number;
  size?: number;
  /** `onDark`: di atas kartu charcoal (progres Hari Ini). */
  tone?: 'default' | 'onDark';
}

/** Cincin target harian (05 §6). Lebih dari target tetap penuh; angkanya yang bercerita. */
export function TargetRing({
  minutes,
  targetMinutes,
  size = 132,
  tone = 'default',
}: TargetRingProps) {
  const onDark = tone === 'onDark';
  const { t } = useTranslation();
  const stroke = Math.max(8, Math.round(size / 12));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = targetMinutes > 0 ? Math.min(1, minutes / targetMinutes) : 0;
  const done = Math.floor(minutes);
  return (
    <div
      role="img"
      aria-label={t('focus.stats.ringLabel', { done, target: targetMinutes })}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className={onDark ? 'stroke-white/15' : 'stroke-secondary'}
        />
        {ratio > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${ratio * circumference} ${circumference}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            className={cn(
              'transition-[stroke-dasharray] duration-500',
              onDark ? 'stroke-sand' : 'stroke-primary',
            )}
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tabular-nums">{done}</span>
        <span className="text-xs text-muted-foreground">
          {t('focus.stats.ringUnit', { target: formatMinutes(targetMinutes, t) })}
        </span>
      </div>
    </div>
  );
}

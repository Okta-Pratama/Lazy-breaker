import { useTranslation } from 'react-i18next';

/** Cincin sisa Waktu Santai: penuh = sisa seluruh jatah, kosong = habis. */
export function QuotaRing({
  remaining,
  granted,
  size = 148,
}: {
  remaining: number;
  granted: number;
  size?: number;
}) {
  const { t } = useTranslation();
  const stroke = Math.max(8, Math.round(size / 12));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = granted > 0 ? Math.min(1, remaining / granted) : 0;
  return (
    <div
      role="img"
      aria-label={t('guard.summary.ringLabel', { remaining, granted })}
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
          className="stroke-secondary"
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
            className="stroke-primary transition-[stroke-dasharray] duration-500 motion-reduce:transition-none"
          />
        ) : null}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-semibold tabular-nums">{remaining}</span>
        <span className="text-xs text-muted-foreground">
          {t('guard.summary.ringUnit', { granted })}
        </span>
      </div>
    </div>
  );
}

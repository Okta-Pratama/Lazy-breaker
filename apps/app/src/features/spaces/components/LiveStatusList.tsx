import { elapsedSeconds, type MemberLiveStatus } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

const DOT: Record<MemberLiveStatus['status'], string> = {
  working: 'bg-emerald-500',
  idle: 'bg-amber-400',
  online: 'bg-sky-500',
  offline: 'bg-muted-foreground/40',
};

function clock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * "Sedang apa" anggota (11-fitur-tim §5.2). Jam dihitung di klien dari `started_at`, jadi semua
 * orang melihat angka yang sama tanpa server mengirim detik demi detik.
 */
export function LiveStatusList({
  statuses,
  connected,
  nameOf,
  cardTitleOf,
}: {
  statuses: MemberLiveStatus[];
  connected: boolean;
  nameOf: (userId: string) => string;
  cardTitleOf: (cardId: string | null) => string | null;
}) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => new Date());
  const ticking = statuses.some((s) => s.startedAt !== null);
  useEffect(() => {
    if (!ticking) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [ticking]);

  return (
    <div>
      <p className="text-xs text-muted-foreground">
        {connected ? t('spaces.tracking.live') : t('spaces.tracking.delayed')}
      </p>
      <ul className="mt-3 flex flex-col divide-y">
        {statuses.map((s) => {
          const card = cardTitleOf(s.cardId);
          const label = t(`spaces.tracking.status.${s.status}`);
          return (
            <li
              key={s.userId}
              className="flex items-center gap-3 py-2"
              aria-label={`${nameOf(s.userId)}: ${label}`}
            >
              <span aria-hidden="true" className={cn('size-2.5 rounded-full', DOT[s.status])} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{nameOf(s.userId)}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {label}
                  {card ? ` · ${card}` : null}
                </span>
              </span>
              {s.startedAt && s.status !== 'online' ? (
                <span className="font-mono text-sm tabular-nums">
                  {clock(elapsedSeconds({ started_at: s.startedAt, ended_at: null }, now))}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

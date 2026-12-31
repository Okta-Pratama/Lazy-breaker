import { cn } from '@lazy-breaker/ui';

/** Bilah halus di bawah angka besar. Pelengkap: angkanya selalu tertulis di dekatnya. */
export function Bar({ part, over = false }: { part: number; over?: boolean }) {
  return (
    <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-sm bg-tick-off">
      <div
        className={cn('h-full rounded-sm', over ? 'bg-destructive' : 'bg-sky')}
        style={{ width: `${Math.min(1, Math.max(0, part)) * 100}%` }}
      />
    </div>
  );
}

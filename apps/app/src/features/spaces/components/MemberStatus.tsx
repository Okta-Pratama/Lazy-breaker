import type { MemberLiveStatus } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';

/** Titik dan kalimat "sedang apa": biru selama orangnya sedang membuka aplikasi. */
export function MemberStatus({
  status,
  text,
}: {
  status: MemberLiveStatus | undefined;
  text: string;
}) {
  const here = status?.status === 'working' || status?.status === 'online';
  return (
    <span>
      <span
        aria-hidden="true"
        className={cn(
          'mr-2 inline-block size-2 rounded-full align-[0.05em]',
          here ? 'bg-sky' : 'bg-muted-foreground/40',
        )}
      />
      {text}
    </span>
  );
}

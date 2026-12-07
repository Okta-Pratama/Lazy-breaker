import { defaultSpaceColor, spaceInitials, type SpaceRow } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { User } from 'lucide-react';

/** Kotak inisial berwarna untuk ruang tim; ikon orang untuk Ruang Pribadi. */
export function SpaceBadge({
  space,
  size = 'md',
}: {
  space: Pick<SpaceRow, 'id' | 'name' | 'color' | 'kind'>;
  size?: 'sm' | 'md' | 'lg';
}) {
  const box = { sm: 'size-6 text-[10px]', md: 'size-8 text-xs', lg: 'size-12 text-base' }[size];
  if (space.kind === 'personal') {
    return (
      <span
        aria-hidden="true"
        className={cn('grid shrink-0 place-items-center rounded-md bg-secondary', box)}
      >
        <User className="size-[55%]" strokeWidth={1.75} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn('grid shrink-0 place-items-center rounded-md font-semibold text-white', box)}
      style={{ backgroundColor: space.color ?? defaultSpaceColor(space.id) }}
    >
      {spaceInitials(space.name)}
    </span>
  );
}

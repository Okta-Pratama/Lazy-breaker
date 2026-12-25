import type { Cover } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { COVER_CLASS } from '@/shared/cover';

/** Sampul buku: motif dengan judul di bawahnya dan garis punggung di kiri. */
export function NotebookCover({
  cover,
  title,
  className,
}: {
  cover: Cover;
  title: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'relative flex aspect-[1/1.1] items-end overflow-hidden rounded-md border p-3 before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-black/10',
        COVER_CLASS[cover],
        className,
      )}
    >
      <span className="line-clamp-3 pl-1.5 text-sm leading-snug font-medium wrap-break-word">
        {title}
      </span>
    </span>
  );
}

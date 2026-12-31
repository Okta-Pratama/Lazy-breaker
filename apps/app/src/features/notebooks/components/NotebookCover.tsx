import type { Cover } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { BOOK_CLASS } from '@/shared/cover';

/** Tinggi buku sedikit berbeda-beda, seperti di rak sungguhan; tetap sama untuk judul yang sama. */
const HEIGHTS = ['aspect-[1/1.36]', 'aspect-[1/1.24]', 'aspect-[1/1.3]'];

/** Sampul buku: tegak, berpunggung, dengan judul langsung di sampulnya. */
export function NotebookCover({ cover, title }: { cover: Cover; title: string }) {
  return (
    <span
      className={cn(
        'relative block overflow-hidden rounded-t-md rounded-tl-[3px] pt-[14%] pr-[6%] pl-[16%] before:absolute before:inset-y-0 before:left-0 before:w-[8%] before:bg-black/18',
        HEIGHTS[title.length % HEIGHTS.length],
        BOOK_CLASS[cover],
      )}
    >
      <span className="line-clamp-4 text-[13px] leading-snug max-[359px]:text-xs font-semibold wrap-break-word hyphens-auto">
        {title}
      </span>
    </span>
  );
}

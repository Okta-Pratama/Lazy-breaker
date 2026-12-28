import type { Cover } from '@lazy-breaker/core';
import { cn } from '@lazy-breaker/ui';
import { BOOK_CLASS } from '@/shared/cover';

/** Sampul buku: tegak, berpunggung, dengan judul di label putih dan tepi kertas di kanan. */
export function NotebookCover({ cover, title }: { cover: Cover; title: string }) {
  return (
    <span className="relative mr-1.5 block aspect-[1/1.28]">
      <span
        aria-hidden="true"
        className="absolute inset-y-0.5 -right-1.5 w-3 rounded-r-md border border-[#b5b5b5] bg-[repeating-linear-gradient(90deg,#fff_0_1px,#c4c4c4_1px_2px)] dark:brightness-75"
      />
      <span
        className={cn(
          'absolute inset-0 overflow-hidden rounded-l-[3px] rounded-r-md before:absolute before:inset-y-0 before:left-0 before:w-[12%] before:border-r before:border-black/15 before:bg-black/15',
          BOOK_CLASS[cover],
        )}
      >
        <span className="absolute top-[13%] right-[9%] left-[21%] rounded-[3px] bg-[#fbfbfb] px-2.5 pt-2 pb-3 text-[#262626] ring-1 ring-black/10">
          <span className="line-clamp-3 text-[13px] leading-snug font-medium wrap-break-word">
            {title}
          </span>
          <span aria-hidden="true" className="mt-2 block h-px bg-[#d4d4d4]" />
          <span aria-hidden="true" className="mt-1.5 block h-px w-3/5 bg-[#d4d4d4]" />
        </span>
      </span>
    </span>
  );
}

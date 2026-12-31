import { cn } from '@lazy-breaker/ui';
import { useState } from 'react';
import { BOOK_CLASS } from '@/shared/cover';
import { useCoverUrl } from '../lib/hooks';

const COLORS = ['book-violet', 'book-coral', ...Object.values(BOOK_CLASS)];

function colorFor(title: string): string {
  let hash = 0;
  for (const char of title) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619) >>> 0;
  return COLORS[(hash >>> 16) % COLORS.length] ?? BOOK_CLASS.charcoal;
}

/**
 * Sampul dari Storage (sekali diekstrak saat ditambahkan). Tanpa sampul / offline: warna polos,
 * supaya tidak ada gambar rusak. Judulnya hanya ditulis di rak; di tempat lain ada di sebelahnya.
 */
export function BookCover({
  title,
  coverPath,
  titled = false,
  className,
}: {
  title: string;
  coverPath: string | null;
  /** Di rak: judulnya ditulis di sampul yang tidak bergambar. */
  titled?: boolean;
  className?: string;
}) {
  const { url, refresh } = useCoverUrl(coverPath);
  // Disimpan per URL: URL baru (diperbarui atau diminta ulang) dicoba lagi, bukan polos selamanya.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [retried, setRetried] = useState(false);
  const failed = url !== null && url === failedUrl;
  return (
    <div
      aria-hidden="true"
      className={cn(
        'aspect-[2/3] shrink-0 overflow-hidden rounded-sm border bg-secondary',
        className,
      )}
    >
      {url && !failed ? (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
          onError={() => {
            setFailedUrl(url);
            // Sekali minta URL baru (yang lama mungkin kedaluwarsa); gagal lagi = polos.
            if (!retried) {
              setRetried(true);
              refresh();
            }
          }}
        />
      ) : (
        <div
          className={cn(
            'relative size-full before:absolute before:inset-y-0 before:left-0 before:w-[8%] before:bg-black/18',
            colorFor(title),
          )}
        >
          {titled ? (
            <span className="block pt-[14%] pr-[6%] pl-[16%]">
              <span className="line-clamp-5 text-[13px] leading-snug max-[359px]:text-xs font-semibold wrap-break-word hyphens-auto">
                {title}
              </span>
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const value = Math.round(Math.min(100, Math.max(0, percent)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="h-1 w-full overflow-hidden rounded-[2px] bg-secondary"
    >
      <div className="h-full bg-primary" style={{ width: `${String(value)}%` }} />
    </div>
  );
}

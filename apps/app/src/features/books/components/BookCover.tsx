import { cn } from '@lazy-breaker/ui';
import { useState } from 'react';
import { COVER_CLASS } from '@/shared/cover';
import { useCoverUrl } from '../lib/hooks';

// Motif yang sama dengan sampul buku sendiri. Yang biru tidak dipakai: biru berarti "sekarang".
const PATTERNS = [COVER_CLASS.charcoal, COVER_CLASS.paper, COVER_CLASS.slate];

function patternFor(title: string): string {
  let hash = 0;
  for (const char of title) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619) >>> 0;
  return PATTERNS[(hash >>> 16) % PATTERNS.length] ?? COVER_CLASS.charcoal;
}

/**
 * Sampul dari Storage (sekali diekstrak saat ditambahkan). Tanpa sampul / offline: motif polos,
 * supaya tidak ada gambar rusak. Judulnya tidak ditulis di sini karena selalu ada di sebelahnya.
 */
export function BookCover({
  title,
  coverPath,
  className,
}: {
  title: string;
  coverPath: string | null;
  className?: string;
}) {
  const { url, refresh } = useCoverUrl(coverPath);
  // Disimpan per URL: URL baru (diperbarui atau diminta ulang) dicoba lagi, bukan motif selamanya.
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
            // Sekali minta URL baru (yang lama mungkin kedaluwarsa); gagal lagi = motif.
            if (!retried) {
              setRetried(true);
              refresh();
            }
          }}
        />
      ) : (
        <div
          className={cn(
            'relative size-full before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-black/10',
            patternFor(title),
          )}
        />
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

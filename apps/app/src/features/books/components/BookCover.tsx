import { cn } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useCoverUrl } from '../lib/hooks';

// Nada tanah yang kalem (tema minimalis, About #84); teks putih tetap ≥ 4,5:1 di semuanya.
const palette = ['#343434', '#5c5a55', '#6b5e4a', '#4a5a56', '#5a4b4b', '#4b5262'];

function colorFor(title: string): string {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0;
  return palette[hash % palette.length] ?? '#343434';
}

/**
 * Sampul dari Storage (sekali diekstrak saat ditambahkan). Tanpa sampul / offline: kotak warna
 * dengan judul, supaya kartu tetap bisa dikenali dan tidak ada gambar rusak.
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
  const url = useCoverUrl(coverPath);
  const [failed, setFailed] = useState(false);
  return (
    <div
      className={cn(
        'relative aspect-[2/3] w-full overflow-hidden rounded-md border bg-secondary shadow-sm',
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
          onError={() => setFailed(true)}
        />
      ) : (
        <div
          aria-hidden="true"
          className="flex size-full items-end p-2 text-white"
          style={{ backgroundColor: colorFor(title) }}
        >
          <span className="line-clamp-4 text-xs leading-snug font-bold">{title}</span>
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
      className="h-1.5 w-full overflow-hidden rounded-full bg-secondary"
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${String(value)}%` }} />
    </div>
  );
}

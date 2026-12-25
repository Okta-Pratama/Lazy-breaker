import { isTemplateId } from '@lazy-breaker/core';
import { useQuery } from '@tanstack/react-query';
import { Shapes } from 'lucide-react';
import { useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useOnline } from '@/shared/use-online';
import type { WhiteboardRow } from '../lib/hooks';
import { TEMPLATE_ICONS } from '../lib/template-icons';

/** URL thumbnail dari bucket privat (bertanda tangan 1 jam, disimpan di cache react-query). */
function useThumbnailUrl(path: string | null): string | null {
  const { whiteboards } = useData();
  const online = useOnline();
  const query = useQuery({
    queryKey: ['whiteboard-thumb', path],
    queryFn: () => whiteboards.signedUrl(path ?? '', 60 * 60),
    enabled: path !== null && online,
    staleTime: 50 * 60 * 1000,
    gcTime: 55 * 60 * 1000,
    retry: false,
  });
  return query.data ?? null;
}

/** Gambar kecil isi papan; ikon template bila belum ada thumbnail atau sedang offline. */
export function WhiteboardThumbnail({ row }: { row: WhiteboardRow }) {
  const url = useThumbnailUrl(row.thumbnail_path);
  const [failed, setFailed] = useState<string | null>(null);
  const Icon = isTemplateId(row.template) ? TEMPLATE_ICONS[row.template] : Shapes;

  return (
    <span className="flex aspect-video items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground max-sm:w-16 max-sm:shrink-0">
      {url && failed !== url ? (
        // Dekoratif: judul papan sudah ada di tautan yang sama.
        <img
          src={url}
          alt=""
          loading="lazy"
          onError={() => setFailed(url)}
          // Papannya sendiri membalik warna di tema gelap; gambar kecilnya mengikuti (T61).
          className="size-full bg-white object-contain dark:hue-rotate-180 dark:invert-[0.93]"
        />
      ) : (
        <Icon aria-hidden="true" strokeWidth={1.5} className="size-5 sm:size-8" />
      )}
    </span>
  );
}

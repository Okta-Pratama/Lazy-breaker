import { frameCacheKey, useLiveRows } from '@lazy-breaker/db';
import { cn } from '@lazy-breaker/ui';
import { Frame } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useData } from '@/app/data/data-context';
import { useOnline } from '@/shared/use-online';
import { useWhiteboardFrames } from '../lib/hooks';
import { useLinkedFrame, type LinkedFrame } from '../lib/linked-frame';
import { useIsDark } from '@/shared/use-is-dark';
import { BlobImage } from './BlobImage';

type CoverSize = 'card' | 'detail' | 'page';
/** `page`: mengisi kotaknya di halaman buku. */
const SIZE: Record<CoverSize, string> = { card: 'h-32', detail: 'h-60', page: 'h-full' };

/**
 * Sampul kartu dari bingkai papan tulis (About #176). Tingginya tetap dan yang tampak bagian
 * atasnya, supaya kolom tidak memanjang. Dekoratif: judul kartu dan nama bingkai ada di dekatnya.
 */
export function FrameCover({ frameId, size }: { frameId: string; size: CoverSize }) {
  const linked = useLinkedFrame(frameId);
  if (!linked || linked.row.removed_at) return null;
  return <CoverImage row={linked.row} size={size} />;
}

function CoverImage({ row, size }: { row: LinkedFrame['row']; size: CoverSize }) {
  const { db } = useData();
  const frames = useWhiteboardFrames();
  const theme = useIsDark() ? 'dark' : 'light';
  const online = useOnline();
  const box = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  const cached = useLiveRows(
    () => db.whiteboard_frame_cache.get(frameCacheKey(row.id, theme)),
    [db, row.id, theme],
  );

  // Papan tugas bisa berisi banyak kartu: gambarnya baru diambil saat kartunya hampir terlihat.
  useEffect(() => {
    if (seen || !box.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setSeen(true);
      },
      { rootMargin: '200px' },
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [seen]);

  useEffect(() => {
    // Hasilnya masuk ke salinan di perangkat, yang dipantau di atas.
    if (seen) void frames?.image(row, theme);
  }, [frames, row, theme, seen, online]);

  const wide = row.width >= row.height;
  return (
    <span
      ref={box}
      className={cn(
        'flex w-full justify-center overflow-hidden bg-muted text-muted-foreground',
        SIZE[size],
      )}
    >
      {cached ? (
        <BlobImage blob={cached.blob} wide={wide} />
      ) : (
        <Frame aria-hidden="true" strokeWidth={1.5} className="size-6 self-center" />
      )}
    </span>
  );
}

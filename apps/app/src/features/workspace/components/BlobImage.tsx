import { cn } from '@lazy-breaker/ui';
import { useEffect, useRef } from 'react';

/**
 * Gambar rancangan dari Blob lokal. Rancangan tegak (layar HP) tampil sebagai lembar di tengah,
 * yang mendatar memenuhi lebar; keduanya memperlihatkan bagian atasnya. Dekoratif.
 */
export function BlobImage({ blob, wide }: { blob: Blob; wide: boolean }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  return (
    <img
      ref={image}
      alt=""
      draggable={false}
      className={cn(
        'object-top',
        wide
          ? 'size-full object-cover'
          : 'mt-3 h-auto w-[52%] self-start rounded-t-md border border-b-0',
      )}
    />
  );
}

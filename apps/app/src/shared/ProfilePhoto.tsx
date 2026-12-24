import { spaceInitials } from '@lazy-breaker/core';
import { blobToDataUrl } from '@lazy-breaker/db';
import { cn } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useData } from '@/app/data/data-context';

/** Foto profil bulat, atau inisial bila belum ada foto atau sedang offline. */
export function ProfilePhoto({
  path,
  name,
  className,
}: {
  path: string | null;
  name: string;
  /** Ukuran dan besar hurufnya, mis. `size-9 text-xs`. */
  className?: string;
}) {
  const { avatars } = useData();
  const photo = useQuery({
    queryKey: ['avatar', path],
    queryFn: async () => blobToDataUrl(await avatars.download(path ?? ''), 'image/jpeg'),
    enabled: path !== null,
    staleTime: Infinity,
    retry: false,
  });
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary font-medium text-foreground shadow-[inset_0_0_0_1px_var(--input)]',
        className,
      )}
    >
      {path !== null && photo.data ? (
        <img src={photo.data} alt="" className="size-full object-cover" />
      ) : (
        spaceInitials(name)
      )}
    </span>
  );
}

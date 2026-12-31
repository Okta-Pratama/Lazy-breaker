import { spaceInitials } from '@lazy-breaker/core';
import { blobToDataUrl } from '@lazy-breaker/db';
import { cn } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useData } from '@/app/data/data-context';

/** Inisial tiap orang punya warnanya sendiri, supaya mudah dibedakan di papan tim (About #274). */
const TINTS = ['#cfe3f5', '#d3ead8', '#fbe3b5', '#fad5cf', '#ded6f5', '#f8d5e4'];

function tintOf(name: string): string | undefined {
  let sum = 0;
  for (const char of name) sum = (sum * 31 + (char.codePointAt(0) ?? 0)) % 9973;
  return TINTS[sum % TINTS.length];
}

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
      style={{ backgroundColor: tintOf(name) }}
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-full font-medium text-[#17364d]',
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

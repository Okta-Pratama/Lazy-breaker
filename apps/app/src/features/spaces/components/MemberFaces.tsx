import { cn } from '@lazy-breaker/ui';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { useMemberNames, useMemberProfiles, useSpaceMembers } from '../lib/hooks';

const SHOWN = 4;
/** Di HP kepala halamannya berbagi tempat dengan nama tim. */
const SHOWN_PHONE = 2;
const MORE =
  'grid size-8 place-items-center rounded-full bg-secondary text-xs font-medium text-foreground ring-2 ring-background';

/** Foto anggota yang bertumpuk; sisanya jadi angka. Dekoratif: namanya ada di tombol yang memuatnya. */
export function MemberFaces({ spaceId, className }: { spaceId: string; className?: string }) {
  const members = useSpaceMembers(spaceId) ?? [];
  const profiles = useMemberProfiles(spaceId);
  const nameOf = useMemberNames(spaceId);
  // Lima orang tampil berlima, bukan empat dan "+1".
  const shown = members.length <= SHOWN + 1 ? members : members.slice(0, SHOWN);
  const fitsPhone = members.length <= SHOWN_PHONE + 1;
  return (
    <span aria-hidden="true" className={cn('flex -space-x-1', className)}>
      {shown.map((m, i) => {
        const profile = profiles.find((p) => p.userId === m.user_id);
        return (
          <ProfilePhoto
            key={m.id}
            path={profile?.avatarPath ?? null}
            name={profile?.displayName || nameOf(m.user_id)}
            className={cn(
              'size-8 text-xs ring-2 ring-background',
              !fitsPhone && i >= SHOWN_PHONE && 'max-sm:hidden',
            )}
          />
        );
      })}
      {members.length > shown.length ? (
        <span className={cn(MORE, 'max-sm:hidden')}>+{members.length - shown.length}</span>
      ) : null}
      {fitsPhone ? null : (
        <span className={cn(MORE, 'sm:hidden')}>+{members.length - SHOWN_PHONE}</span>
      )}
    </span>
  );
}

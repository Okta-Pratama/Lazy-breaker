import type { ManagedUser } from '@lazy-breaker/core';
import { VillagePicture } from '@/shared/pictures/VillagePicture';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { useWideSettings } from '@/shared/settings-sections';
import { UserTags } from './UserTags';

/** Foto, nama, dan email di garis tanah yang sama dengan halaman lain. */
export function UserHead({ user }: { user: ManagedUser }) {
  const wide = useWideSettings();
  // Di PC judul halamannya "Pengaturan", jadi nama ini satu tingkat di bawahnya.
  const Name = wide ? 'h2' : 'h1';
  return (
    <div className="flex items-end justify-between gap-6 border-b-[3px] border-art-leaf">
      <div className="flex min-w-0 flex-1 items-center gap-4 pb-5">
        <ProfilePhoto path={null} name={user.name} className="size-13 text-lg sm:size-15" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Name className="text-[min(1.375rem,max(22px,6.4vw))] leading-[1.2] font-semibold tracking-tight wrap-anywhere sm:text-[1.625rem]">
              {user.name}
            </Name>
            <UserTags user={user} />
          </div>
          <p className="mt-0.5 text-sm wrap-anywhere text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <div className="-mb-px w-44 shrink-0 max-sm:hidden">
        <VillagePicture className="w-full" />
      </div>
    </div>
  );
}

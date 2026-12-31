import type { Cover } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { COVER_CLASS } from './cover';
import { BalloonScene } from './pictures/BalloonScene';
import { ProfilePhoto } from './ProfilePhoto';

/** Kepala halaman profil: sampul selebar layar di HP, foto, nama, kesibukan, dan tentang. */
export function ProfileHeader({
  cover,
  photoPath,
  name,
  headline,
  bio,
  backTo,
  action,
  children,
}: {
  cover: Cover;
  photoPath: string | null;
  name: string;
  headline: string | null;
  bio: string | null;
  backTo: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <header>
      <div
        className={cn(
          'relative -mx-5 -mt-6 h-40 overflow-hidden px-2 pt-2 sm:mx-0 sm:mt-0 sm:h-52 sm:rounded-lg',
          COVER_CLASS[cover],
        )}
      >
        <BalloonScene className="absolute inset-0 size-full" />
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="relative text-current hover:bg-current/10"
        >
          <Link to={backTo} aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-x-4 sm:px-6">
        <ProfilePhoto
          path={photoPath}
          name={name}
          className="relative -mt-10 size-20 border-4 border-background text-xl"
        />
        <div className="pt-3">{action}</div>
      </div>
      <div className="mt-3 max-w-[70ch] sm:px-6">
        <h1 className="text-2xl leading-[1.2] font-semibold tracking-tight wrap-break-word">
          {name}
        </h1>
        {headline ? <p className="mt-1 text-sm wrap-break-word">{headline}</p> : null}
        {bio ? (
          <p className="mt-1.5 text-sm wrap-break-word whitespace-pre-line text-muted-foreground">
            {bio}
          </p>
        ) : null}
        {children}
      </div>
    </header>
  );
}

import { Button, Section, Skeleton } from '@lazy-breaker/ui';
import { Pencil, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { NotebookGrid, useNotebooks } from '@/features/notebooks';
import { useMemberCounts, useMySpaces } from '@/features/spaces';
import { LinkRows } from '@/shared/LinkRows';
import { PAGE_CLASS } from '@/shared/Page';
import { ProfileHeader } from '@/shared/ProfileHeader';
import { ProfileNumbers } from '@/shared/ProfileNumbers';
import { useBackTo } from '@/shared/use-back-to';
import { useDocumentTitle } from '@/shared/use-document-title';
import { EditProfileSheet } from '../components/EditProfileSheet';
import { useMyNumbers } from '../lib/use-my-numbers';

const BOOKS_SHOWN = 6;

/** Profil saya: siapa saya, angka bulan ini, dan tim yang saya ikuti (About #179). */
export function Component() {
  const { t } = useTranslation();
  const profile = useProfile();
  const backTo = useBackTo('/');
  useDocumentTitle(t('profile.title'));
  const numbers = useMyNumbers(profile?.timezone);
  const teams = useMySpaces()?.filter((s) => s.kind === 'team');
  const counts = useMemberCounts();
  const written = useNotebooks({ writtenBy: useData().session?.userId });
  const [editing, setEditing] = useState(false);

  if (!profile) {
    return (
      <div className={PAGE_CLASS}>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  return (
    <div className={PAGE_CLASS}>
      <ProfileHeader
        cover={profile.cover}
        photoPath={profile.avatar_path}
        name={profile.display_name?.trim() || t('profile.title')}
        headline={profile.headline}
        bio={profile.bio}
        backTo={backTo}
        action={
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" strokeWidth={1.75} />
            {t('profile.edit')}
          </Button>
        }
      >
        {profile.headline || profile.bio ? null : (
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.addAbout')}</p>
        )}
      </ProfileHeader>
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 sm:px-6 lg:grid-cols-2 lg:gap-x-14">
        <section aria-label={t('profile.numbers')} className="min-w-0">
          {numbers ? <ProfileNumbers numbers={numbers} /> : <Skeleton className="h-20 w-full" />}
        </section>
        {teams === undefined ? (
          <Skeleton className="h-32 w-full" />
        ) : teams.length === 0 ? (
          <Section id="profile-teams" title={t('profile.teams')}>
            <p className="text-sm text-muted-foreground">{t('profile.noTeams')}</p>
          </Section>
        ) : (
          <LinkRows
            id="profile-teams"
            title={t('profile.teams')}
            back="/profile"
            items={teams.map(({ space, role }) => ({
              to: `/spaces/${space.id}`,
              icon: Users,
              title: space.name,
              note: t('profile.teamNote', {
                role: t(`spaces.roles.${role}`),
                count: counts?.get(space.id) ?? 1,
              }),
            }))}
          />
        )}
      </div>
      {written && written.length > 0 ? (
        <Section
          id="profile-books"
          title={t('notebooks.mine')}
          className="mt-10 sm:px-6"
          action={
            <Button asChild variant="link" size="link">
              <Link to="/focus?view=books">{t('profile.allBooks')}</Link>
            </Button>
          }
        >
          <NotebookGrid
            items={written.slice(0, BOOKS_SHOWN)}
            back="/profile"
            className="mt-4 grid-cols-2 sm:grid-cols-4 lg:grid-cols-6"
          />
        </Section>
      ) : null}
      <EditProfileSheet profile={profile} open={editing} onOpenChange={setEditing} />
    </div>
  );
}

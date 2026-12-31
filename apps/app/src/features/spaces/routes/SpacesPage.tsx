import { Button, ListRow, ROW_LINK_CLASS, Section, Skeleton } from '@lazy-breaker/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Page } from '@/shared/Page';
import { SailboatPicture } from '@/shared/pictures/SailboatPicture';
import { CreateSpaceSheet } from '../components/CreateSpaceSheet';
import { JoinByLink } from '../components/JoinByLink';
import { MyInvites } from '../components/MyInvites';
import { SpaceBadge } from '../components/SpaceBadge';
import { useMemberCounts, useMySpaces } from '../lib/hooks';
import { peopleHome } from '../lib/team-link';

/** `/spaces`: timku, membuat tim baru, dan bergabung lewat tautan undangan. */
export function Component() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const teams = useMySpaces()?.filter((s) => s.kind === 'team');
  const counts = useMemberCounts();
  const [creating, setCreating] = useState(false);

  return (
    <Page
      picture={<SailboatPicture />}
      title={t('spaces.list.title')}
      description={t('spaces.list.description')}
      actions={
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('spaces.create.action')}
        </Button>
      }
    >
      <MyInvites />
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        <Section id="my-teams" title={t('spaces.list.mine')}>
          {teams === undefined ? (
            <Skeleton className="h-24 w-full" aria-busy="true" />
          ) : teams.length === 0 ? (
            <p className="py-3 text-sm text-pretty text-muted-foreground">
              {t('spaces.list.empty')}
            </p>
          ) : (
            <ul className="divide-y">
              {teams.map(({ space }) => (
                <ListRow
                  key={space.id}
                  align="center"
                  lead={<SpaceBadge space={space} />}
                  title={
                    <Link to={`/spaces/${space.id}`} className={ROW_LINK_CLASS}>
                      {space.name}
                    </Link>
                  }
                  note={t('spaces.list.memberCount', { count: counts?.get(space.id) ?? 1 })}
                />
              ))}
            </ul>
          )}
        </Section>
        <Section id="join-team" title={t('spaces.join.action')}>
          <JoinByLink onOpen={(token) => void navigate(`/invite/${token}`)} />
        </Section>
      </div>
      <CreateSpaceSheet
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          // Tim baru masih kosong: yang pertama dibutuhkan adalah mengundang anggotanya.
          void navigate(peopleHome(id));
        }}
      />
    </Page>
  );
}

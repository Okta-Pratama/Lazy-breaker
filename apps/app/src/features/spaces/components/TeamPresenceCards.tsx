import { callName } from '@lazy-breaker/core';
import { cn, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { TODAY_CARD } from '@/shared/today-card';
import { useMemberNames, useMySpaces, useSpaceLive, type MySpace } from '../lib/hooks';
import { peopleHome } from '../lib/team-link';

const MAX_NAMES = 3;

/**
 * "Timmu sekarang" di Hari Ini (11 §8): siapa selain saya yang sedang membuka Lazybreaker. Ruang
 * yang sepi tidak ditulis, dan bagiannya hilang bila semuanya sepi.
 */
export function TeamPresenceCards() {
  const { t } = useTranslation();
  const teams = (useMySpaces() ?? []).filter((s) => s.kind === 'team');
  if (teams.length === 0) return null;
  return (
    <Section
      id="team-presence-title"
      title={t('spaces.tracking.todayTeam')}
      className={cn(TODAY_CARD, 'not-has-[li]:hidden')}
    >
      <ul className="divide-y">
        {teams.map((team) => (
          <TeamPresenceItem key={team.space.id} team={team} />
        ))}
      </ul>
    </Section>
  );
}

function TeamPresenceItem({ team }: { team: MySpace }) {
  const me = useData().session?.userId;
  const { statuses } = useSpaceLive(team.space.id);
  const others = (statuses ?? []).filter((s) => s.status !== 'offline' && s.userId !== me);
  // Nama anggota diminta ke server, jadi baru dimuat bila memang ada yang perlu disebut.
  return others.length === 0 ? null : (
    <OnlineRow team={team} userIds={others.map((s) => s.userId)} />
  );
}

function OnlineRow({ team, userIds }: { team: MySpace; userIds: string[] }) {
  const { t, i18n } = useTranslation();
  const nameOf = useMemberNames(team.space.id);
  const names = userIds.slice(0, MAX_NAMES).map((id) => callName(nameOf(id)));
  const rest = userIds.length - names.length;
  if (rest > 0) names.push(t('spaces.tracking.moreMembers', { count: rest }));
  return (
    <ListRow
      title={
        <Link to={peopleHome(team.space.id)} className={ROW_LINK_CLASS}>
          {team.space.name}
        </Link>
      }
      note={t('spaces.tracking.onlineNow', {
        names: new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(names),
      })}
    />
  );
}

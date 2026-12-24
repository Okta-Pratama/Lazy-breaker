import { ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMySpaces, useSpaceLive, type MySpace } from '../lib/hooks';

/** "Tim X · N online" di Hari Ini (11-fitur-tim §8). Tanpa ruang tim = tidak tampil. */
export function TeamPresenceCards() {
  const { t } = useTranslation();
  const spaces = useMySpaces();
  const teams = (spaces ?? []).filter((s) => s.kind === 'team');
  if (teams.length === 0) return null;
  return (
    <Section id="team-presence-title" title={t('spaces.tracking.liveTitle')}>
      <ul className="divide-y">
        {teams.map((team) => (
          <TeamPresenceItem key={team.space.id} team={team} />
        ))}
      </ul>
    </Section>
  );
}

function TeamPresenceItem({ team }: { team: MySpace }) {
  const { t } = useTranslation();
  const { statuses } = useSpaceLive(team.space.id);
  const online = (statuses ?? []).filter((s) => s.status !== 'offline').length;
  return (
    <ListRow
      title={
        <Link
          to={`/spaces/${team.space.id}/tracking`}
          aria-label={t('spaces.tracking.todayTitle', { name: team.space.name, count: online })}
          className={ROW_LINK_CLASS}
        >
          {team.space.name}
        </Link>
      }
      trailing={t('spaces.tracking.onlineCount', { count: online })}
    />
  );
}

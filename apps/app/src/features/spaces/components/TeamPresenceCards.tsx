import { Users } from 'lucide-react';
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
    <section aria-labelledby="team-presence-title" className="mt-6">
      <h2 id="team-presence-title" className="text-[17px] font-semibold tracking-tight">
        {t('spaces.tracking.liveTitle')}
      </h2>
      <ul className="mt-2 flex flex-col gap-2">
        {teams.map((team) => (
          <TeamPresenceItem key={team.space.id} team={team} />
        ))}
      </ul>
    </section>
  );
}

function TeamPresenceItem({ team }: { team: MySpace }) {
  const { t } = useTranslation();
  const { statuses } = useSpaceLive(team.space.id);
  const online = (statuses ?? []).filter((s) => s.status !== 'offline').length;
  return (
    <li>
      <Link
        to={`/spaces/${team.space.id}/tracking`}
        className="flex min-h-11 items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Users aria-hidden="true" className="size-4 shrink-0 text-primary" strokeWidth={1.75} />
        <span className="min-w-0 flex-1 truncate font-medium">
          {t('spaces.tracking.todayTitle', { name: team.space.name, count: online })}
        </span>
      </Link>
    </li>
  );
}

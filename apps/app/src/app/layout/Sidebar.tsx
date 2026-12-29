import { cn } from '@lazy-breaker/ui';
import {
  CalendarDays,
  Kanban,
  NotebookText,
  Search,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useProfile } from '@/app/data/hooks';
import { TEAM_VIEWS, teamViewOf, teamViewPath, type TeamView } from '@/features/productivity';
import { openSearch } from '@/features/search';
import { SpaceBadge, useMySpaces, type MySpace } from '@/features/spaces';
import { Logo } from '@/shared/Logo';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { useGlide } from '@/shared/use-glide';
import { usePlatform } from '../use-platform';
import {
  activeTeamId,
  findActiveNavKey,
  navItems,
  unavailableBadgeKey,
  type NavItem,
} from './nav-items';

/** Dipisah jarak dari menu harian. */
const SET_APART = 'settings';

/** Tulisan yang baru terlihat saat sidebar melebar; letaknya tetap, jadi ikonnya tidak bergeser. */
const REVEAL =
  'can-hover:opacity-0 can-hover:transition-opacity can-hover:delay-150 can-hover:duration-150 can-hover:group-hover/side:opacity-100 can-hover:group-hover/side:delay-100 can-hover:group-has-focus-visible/side:opacity-100';

const LABEL = cn(
  'w-full text-center text-xs leading-tight can-hover:w-auto can-hover:text-left can-hover:text-sm can-hover:whitespace-nowrap',
  REVEAL,
);
const ITEM =
  'relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-0.5 py-2 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar can-hover:min-h-11 can-hover:flex-row can-hover:justify-start can-hover:gap-3.5 can-hover:px-3 can-hover:py-0';
const IDLE = 'text-muted-foreground hover:bg-secondary hover:text-foreground';

/**
 * Sidebar ≥640px. Dengan mouse hanya ikon yang tampil, lalu melebar selama ditunjuk (About #164).
 * Ia melayang di atas halaman, jadi isi halaman tidak ikut bergeser. Memakai `:focus-visible`,
 * bukan `:focus-within`: menu yang baru diklik tetap memegang fokus dan akan menahannya terbuka.
 * Tanpa mouse (tablet) tidak ada hover, jadi nama menu tampil kecil di bawah ikon (About #154).
 */
export function Sidebar() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const activeKey = findActiveNavKey(pathname);
  const teamId = activeTeamId(pathname);
  // Hanya halaman timnya sendiri yang punya bagian; laporan dan profil anggota menandai timnya.
  const teamView =
    teamId && pathname === `/spaces/${teamId}` ? teamViewOf(new URLSearchParams(search)) : null;
  const teams = useMySpaces()?.filter((s) => s.kind === 'team') ?? [];
  // Daftar tim menggeser menu di bawahnya, jadi penandanya dihitung lagi saat jumlahnya berubah.
  const glide = useGlide<HTMLDivElement>(
    `${activeKey ?? `team:${teamId ?? ''}:${teamView ?? ''}`}/${String(teams.length)}`,
  );
  const settings = navItems.filter((i) => i.key === SET_APART);

  return (
    <div className="sticky top-0 z-40 hidden h-dvh w-[104px] shrink-0 can-hover:w-[72px] sm:block">
      <aside
        className={cn(
          'group/side absolute inset-y-0 left-0 flex w-full flex-col overflow-hidden border-r bg-sidebar',
          // Jeda singkat: tidak membuka saat kursor hanya lewat, tidak menutup saat meleset sedikit.
          'can-hover:transition-[width,box-shadow] can-hover:delay-150 can-hover:duration-200 can-hover:ease-out',
          'can-hover:hover:w-[236px] can-hover:hover:shadow-[8px_0_32px_rgb(0_0_0/0.14)] can-hover:hover:delay-100',
          'can-hover:has-focus-visible:w-[236px] can-hover:has-focus-visible:shadow-[8px_0_32px_rgb(0_0_0/0.14)]',
        )}
      >
        <div className="flex shrink-0 pt-6 pb-6 pl-[37px] can-hover:pl-[21px]">
          <Logo className="h-[26px]" wordClassName={cn('opacity-0', REVEAL)} />
        </div>
        <nav
          aria-label={t('nav.main')}
          className="scroll-shadow flex-1 overflow-x-hidden overflow-y-auto px-1.5 pb-4 [scrollbar-width:none] can-hover:px-3.5"
        >
          <div ref={glide} className="group/glide relative">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-(--glide-h) translate-y-(--glide-y) rounded-md bg-secondary opacity-0 duration-350 ease-out group-data-glide-ready/glide:transition-[translate,opacity] group-data-glide-shown/glide:opacity-100"
            />
            <ul>
              <li className="mb-4">
                <button
                  type="button"
                  onClick={openSearch}
                  aria-keyshortcuts="Control+K Meta+K"
                  data-glide-item
                  className={cn(ITEM, IDLE, 'w-full')}
                >
                  <Search aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                  <span className={LABEL}>{t('nav.search')}</span>
                </button>
              </li>
              {navItems
                .filter((i) => i.key !== SET_APART)
                .map((item) => (
                  <li key={item.key}>
                    <SidebarLink item={item} active={item.key === activeKey} />
                  </li>
                ))}
            </ul>
            <h2
              id="nav-teams"
              className={cn(
                'mt-4 mb-1 px-0.5 text-center text-xs text-muted-foreground can-hover:px-3 can-hover:text-left',
                REVEAL,
              )}
            >
              {t('nav.teams')}
            </h2>
            <ul aria-labelledby="nav-teams">
              {teams.map((team) => (
                <li key={team.space.id}>
                  <TeamLink
                    team={team}
                    open={team.space.id === teamId}
                    active={team.space.id === teamId && teamView === null}
                  />
                  {team.space.id === teamId ? <TeamViews id={teamId} current={teamView} /> : null}
                </li>
              ))}
              <li>
                <Link
                  to="/spaces"
                  aria-current={teamId === '' ? 'page' : undefined}
                  data-glide-item
                  data-glide={teamId === '' ? '' : undefined}
                  className={cn(ITEM, teamId === '' ? 'font-medium text-foreground' : IDLE)}
                >
                  <Users aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                  <span className={LABEL}>{t('nav.newTeam')}</span>
                </Link>
              </li>
            </ul>
            <ul className="mt-4">
              {settings.map((item) => (
                <li key={item.key}>
                  <SidebarLink item={item} active={item.key === activeKey} />
                </li>
              ))}
            </ul>
          </div>
        </nav>
        <div className="shrink-0 px-1.5 pt-2 pb-4 can-hover:px-3.5">
          <ProfileLink active={pathname === '/profile'} />
        </div>
      </aside>
    </div>
  );
}

function ProfileLink({ active }: { active: boolean }) {
  const { t } = useTranslation();
  const profile = useProfile();
  const name = profile?.display_name?.trim() ?? '';
  return (
    <Link
      to="/profile"
      aria-label={t('profile.title')}
      aria-current={active ? 'page' : undefined}
      // Fotonya sedikit lebih besar dari ikon menu, jadi jarak kirinya dikurangi supaya tetap sumbu.
      className={cn(
        ITEM,
        'can-hover:gap-2.5 can-hover:px-2',
        active ? 'bg-secondary font-medium text-foreground' : IDLE,
      )}
    >
      <ProfilePhoto path={profile?.avatar_path ?? null} name={name} className="size-7 text-xs" />
      <span className={cn(LABEL, 'can-hover:min-w-0 can-hover:truncate')}>
        {name || t('profile.title')}
      </span>
    </Link>
  );
}

const VIEW_ICONS: Record<TeamView, LucideIcon> = {
  boards: Kanban,
  meetings: CalendarDays,
  books: NotebookText,
  money: Wallet,
};

/** Bagian tim yang sedang dibuka, di bawah namanya (About #248). */
function TeamViews({ id, current }: { id: string; current: TeamView | null }) {
  const { t } = useTranslation();
  return (
    <ul
      aria-label={t('spaces.views.label')}
      // Memudar saja: elemen yang digeser dengan transform mengacaukan letak kapsul penanda.
      className="mb-2 transition-opacity duration-300 starting:opacity-0"
    >
      {TEAM_VIEWS.map((view) => {
        const Icon = VIEW_ICONS[view];
        const active = view === current;
        return (
          <li key={view}>
            <Link
              to={teamViewPath(id, view)}
              aria-current={active ? 'page' : undefined}
              data-glide-item
              data-glide={active ? '' : undefined}
              className={cn(
                ITEM,
                // Menjorok hanya saat melebar; selagi sempit ikonnya tetap sesumbu dengan menu lain.
                'can-hover:min-h-10 can-hover:transition-[padding,color,background-color] can-hover:group-hover/side:pl-7 can-hover:group-has-focus-visible/side:pl-7',
                active ? 'font-medium text-foreground' : IDLE,
              )}
            >
              <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
              <span className={LABEL}>{t(`spaces.views.${view}`)}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function TeamLink({
  team: { space },
  open,
  active,
}: {
  team: MySpace;
  /** Timnya sedang dibuka, dengan bagian-bagiannya di bawah. */
  open: boolean;
  active: boolean;
}) {
  return (
    <Link
      to={`/spaces/${space.id}`}
      aria-current={active ? 'page' : undefined}
      data-glide-item
      data-glide={active ? '' : undefined}
      // Lencananya 24px, ikon menu 20px: jarak kirinya dikurangi supaya tetap sesumbu.
      className={cn(
        ITEM,
        'can-hover:gap-3 can-hover:px-2.5',
        open ? 'font-medium text-foreground' : IDLE,
      )}
    >
      <SpaceBadge space={space} size="sm" />
      <span
        className={cn(
          LABEL,
          'line-clamp-2 wrap-break-word can-hover:block can-hover:min-w-0 can-hover:truncate',
        )}
      >
        {space.name}
      </span>
    </Link>
  );
}

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const { t } = useTranslation();
  const { capabilities } = usePlatform();
  const Icon = item.icon;
  const badgeKey = unavailableBadgeKey(item, capabilities);
  return (
    <Link
      to={item.path}
      aria-current={active ? 'page' : undefined}
      data-glide-item
      data-glide={active ? '' : undefined}
      className={cn(ITEM, active ? 'font-medium text-foreground' : IDLE)}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <span className={LABEL}>{t(item.labelKey)}</span>
      {/* Keterangan "Aplikasi/Android" cukup untuk pembaca layar; halamannya sendiri menjelaskan. */}
      {badgeKey ? <span className="sr-only">({t(badgeKey)})</span> : null}
    </Link>
  );
}

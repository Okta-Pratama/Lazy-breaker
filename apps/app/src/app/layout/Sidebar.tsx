import { cn } from '@lazy-breaker/ui';
import {
  Bell,
  CalendarDays,
  Kanban,
  NotebookText,
  Search,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type FocusEvent, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useProfile } from '@/app/data/hooks';
import { NoticeBadge, useNoticePanel, useUnreadCount } from '@/features/notices';
import {
  FOCUS_VIEWS,
  focusViewOf,
  focusViewPath,
  TEAM_VIEWS,
  teamViewOf,
  teamViewPath,
} from '@/features/productivity';
import { openSearch } from '@/features/search';
import { SpaceBadge, useMySpaces, type MySpace } from '@/features/spaces';
import { Logo } from '@/shared/Logo';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { useGlide } from '@/shared/use-glide';
import { useMediaQuery } from '@/shared/use-media-query';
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
/** Di atas, bersama Cari dan Pemberitahuan: dipakai dari halaman mana pun. */
const ON_TOP = 'assistant';
/** Menu yang punya bagian, seperti tim. */
const FOCUS = 'focus';

/** Tulisan yang baru terlihat saat sidebar melebar; letaknya tetap, jadi ikonnya tidak bergeser. */
const REVEAL =
  'can-hover:opacity-0 can-hover:transition-opacity can-hover:delay-150 can-hover:duration-150 can-hover:group-hover/side:opacity-100 can-hover:group-hover/side:delay-100 can-hover:group-has-focus-visible/side:opacity-100';

const LABEL = cn(
  'w-full text-center text-xs leading-tight can-hover:w-auto can-hover:text-left can-hover:text-sm can-hover:whitespace-nowrap',
  REVEAL,
);
const ITEM =
  'relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-md px-0.5 py-2 outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar can-hover:min-h-11 can-hover:flex-row can-hover:justify-start can-hover:gap-3.5 can-hover:px-3 can-hover:py-0';
const IDLE = 'text-muted-foreground hover:bg-sky-soft hover:text-foreground';

/**
 * Sidebar ≥640px. Dengan mouse hanya ikon yang tampil, lalu melebar selama ditunjuk (About #164).
 * Ia melayang di atas halaman, jadi isi halaman tidak ikut bergeser. Memakai `:focus-visible`,
 * bukan `:focus-within`: menu yang baru diklik tetap memegang fokus dan akan menahannya terbuka.
 * Bagian Produktif dan tim terbuka saat namanya ditunjuk (About #258).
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
  const focusView = pathname === '/focus' ? focusViewOf(new URLSearchParams(search)) : null;
  // Daftar tim menggeser menu di bawahnya, jadi penandanya dihitung lagi saat jumlahnya berubah.
  const glide = useGlide<HTMLDivElement>(
    `${activeKey ?? `team:${teamId ?? ''}`}/${String(teams.length)}`,
  );
  const { isOpen, groupProps } = useHoverGroup();
  // Panelnya menempel di tepi sidebar yang kecil, jadi sidebar tidak melebar menutupinya.
  const still = useNoticePanel((s) => s.open);
  const settings = navItems.filter((i) => i.key === SET_APART);
  const onTop = navItems.filter((i) => i.key === ON_TOP);

  return (
    <div className="sticky top-0 z-40 hidden h-dvh w-[104px] shrink-0 can-hover:w-[72px] sm:block">
      <aside
        className={cn(
          'absolute inset-y-0 left-0 flex w-full flex-col overflow-hidden border-r bg-sidebar',
          !still && 'group/side',
          // Jeda singkat: tidak membuka saat kursor hanya lewat, tidak menutup saat meleset sedikit.
          'can-hover:transition-[width,box-shadow] can-hover:delay-150 can-hover:duration-200 can-hover:ease-out',
          !still &&
            'can-hover:hover:w-[236px] can-hover:hover:shadow-[8px_0_32px_rgb(0_0_0/0.14)] can-hover:hover:delay-100',
          !still &&
            'can-hover:has-focus-visible:w-[236px] can-hover:has-focus-visible:shadow-[8px_0_32px_rgb(0_0_0/0.14)]',
        )}
      >
        <div className="flex shrink-0 pt-6 pb-6 pl-[37px] can-hover:pl-[21px]">
          <Logo className="h-[30px]" wordClassName={cn('opacity-0', REVEAL)} />
        </div>
        <nav
          aria-label={t('nav.main')}
          className="scroll-shadow [--scroll-bg:var(--sidebar)] flex-1 overflow-x-hidden overflow-y-auto px-1.5 pb-4 [scrollbar-width:none] can-hover:px-3.5"
        >
          <div ref={glide} className="group/glide relative">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-(--glide-h) translate-y-(--glide-y) rounded-md bg-sky-soft opacity-0 duration-350 ease-out group-data-glide-ready/glide:transition-[translate,opacity] group-data-glide-shown/glide:opacity-100"
            />
            <ul>
              <li>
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
              <li>
                <NoticeButton />
              </li>
              {onTop.map((item) => (
                <li key={item.key} className="mb-4">
                  <SidebarLink item={item} active={item.key === activeKey} />
                </li>
              ))}
              {navItems
                .filter((i) => i.key !== SET_APART && i.key !== ON_TOP)
                .map((item) => (
                  <li key={item.key} {...(item.key === FOCUS ? groupProps(FOCUS) : {})}>
                    <SidebarLink
                      item={item}
                      active={item.key === activeKey}
                      inside={item.key === FOCUS && focusView !== null}
                    />
                    {item.key === FOCUS ? (
                      <SubViews
                        label={t('focus.views.label')}
                        open={isOpen(FOCUS, activeKey === FOCUS)}
                        views={FOCUS_VIEWS.map((view) => ({
                          key: view,
                          to: focusViewPath(view),
                          label: t(`focus.views.${view}`),
                          active: view === focusView,
                        }))}
                      />
                    ) : null}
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
                <li key={team.space.id} {...groupProps(team.space.id)}>
                  <TeamLink
                    team={team}
                    active={team.space.id === teamId}
                    inside={team.space.id === teamId && teamView !== null}
                  />
                  <SubViews
                    label={t('spaces.views.label')}
                    open={isOpen(team.space.id, team.space.id === teamId)}
                    views={TEAM_VIEWS.map((view) => ({
                      key: view,
                      to: teamViewPath(team.space.id, view),
                      label: t(`spaces.views.${view}`),
                      active: team.space.id === teamId && view === teamView,
                    }))}
                  />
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
          </div>
        </nav>
        {/* Di luar daftar yang bisa digulir: selalu terlihat sepanjang apa pun daftar timnya. */}
        <div className="shrink-0 border-t px-1.5 pt-2 pb-4 can-hover:px-3.5">
          {settings.map((item) => (
            <SidebarLink key={item.key} item={item} active={item.key === activeKey} pinned />
          ))}
          <ProfileLink active={pathname === '/profile'} />
        </div>
      </aside>
    </div>
  );
}

function NoticeButton() {
  const { t } = useTranslation();
  const count = useUnreadCount();
  const open = useNoticePanel((s) => s.open);
  const setOpen = useNoticePanel((s) => s.setOpen);
  return (
    <button
      type="button"
      data-notice-bell
      data-glide-item
      aria-label={count > 0 ? t('notices.unreadCount', { count }) : t('notices.title')}
      aria-expanded={open}
      onClick={() => setOpen(!open)}
      className={cn(ITEM, 'w-full', open ? 'bg-sky-soft font-medium text-sky' : IDLE)}
    >
      <span className="relative shrink-0">
        <Bell aria-hidden="true" className="size-5" strokeWidth={1.75} />
        <NoticeBadge count={count} />
      </span>
      <span className={LABEL}>{t('notices.title')}</span>
    </button>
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
        active ? 'bg-sky-soft font-medium text-sky' : IDLE,
      )}
    >
      <ProfilePhoto path={profile?.avatar_path ?? null} name={name} className="size-7 text-xs" />
      <span className={cn(LABEL, 'can-hover:min-w-0 can-hover:truncate')}>
        {name || t('profile.title')}
      </span>
    </Link>
  );
}

/** Cukup singkat untuk terasa langsung, cukup lama supaya tidak terbuka saat kursor hanya lewat. */
const OPEN_MS = 120;
/** Meleset sedikit dari tepinya tidak langsung menutup. */
const CLOSE_MS = 250;

const place = (event: PointerEvent) => `${String(event.clientX)},${String(event.clientY)}`;

/**
 * Menu yang bagiannya terbuka hanya selama kursor atau fokus keyboard ada di menu itu atau di
 * daftarnya; paling banyak satu (About #259).
 */
function useHoverGroup() {
  const [opened, setOpened] = useState<string | null>(null);
  const hover = useMediaQuery('(hover: hover) and (pointer: fine)');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const next = useRef<string | null>(null);
  const cursor = useRef('');
  const later = (key: string | null, ms: number) => {
    next.current = key;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpened(key), ms);
  };
  return {
    // Tanpa mouse tidak ada yang bisa ditunjuk: bagian menu yang sedang dibuka selalu tampil.
    isOpen: (key: string, active: boolean) => opened === key || (!hover && active),
    groupProps: (key: string) => ({
      // Bukan `onPointerEnter`: saat satu daftar menutup, menu di bawahnya naik melewati kursor yang
      // diam dan ikut terbuka. Hanya kursor yang benar-benar bergerak yang membuka.
      onPointerMove: (event: PointerEvent) => {
        const at = place(event);
        if (event.pointerType === 'touch' || at === cursor.current) return;
        cursor.current = at;
        if (next.current !== key) later(key, OPEN_MS);
      },
      onPointerLeave: (event: PointerEvent) => {
        // Tanpa ini, kembali ke titik yang persis sama dikira tidak bergerak.
        cursor.current = place(event);
        later(null, CLOSE_MS);
      },
      onFocus: (event: FocusEvent) => {
        if (event.target.matches(':focus-visible')) later(key, 0);
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        const inside = event.currentTarget.contains(event.relatedTarget);
        // Mengklik di tempat lain juga memindahkan fokus; selama masih ditunjuk biarkan terbuka.
        if (!inside && !event.currentTarget.matches(':hover')) later(null, 0);
      },
    }),
  };
}

const VIEW_ICONS: Readonly<Record<string, LucideIcon>> = {
  schedule: CalendarDays,
  boards: Kanban,
  meetings: CalendarDays,
  books: NotebookText,
  money: Wallet,
};

/** Bagian satu menu, di bawah namanya. */
function SubViews({
  label,
  open,
  views,
}: {
  label: string;
  open: boolean;
  views: { key: string; to: string; label: string; active: boolean }[];
}) {
  return (
    <div
      inert={!open}
      aria-hidden={!open || undefined}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] opacity-0',
      )}
    >
      <ul
        aria-label={label}
        className="min-h-0 overflow-hidden can-hover:[&>li:first-child]:pt-0.5"
      >
        {views.map((view) => {
          const Icon = VIEW_ICONS[view.key] ?? Kanban;
          return (
            <li key={view.key}>
              <Link
                to={view.to}
                aria-current={view.active ? 'page' : undefined}
                className={cn(
                  ITEM,
                  // Garisnya tepat di bawah ikon induknya, supaya terbaca bagian itu milik siapa.
                  'focus-visible:ring-inset focus-visible:ring-offset-0 can-hover:ml-[21px] can-hover:min-h-9 can-hover:gap-3 can-hover:rounded-l-none can-hover:border-l-2 can-hover:pl-3.5',
                  view.active ? 'border-sky bg-sky-soft font-medium text-sky' : IDLE,
                )}
              >
                <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
                <span className={LABEL}>{view.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TeamLink({
  team: { space },
  active,
  inside,
}: {
  team: MySpace;
  active: boolean;
  /** Halaman yang dibuka adalah salah satu bagiannya, bukan menu ini sendiri. */
  inside: boolean;
}) {
  return (
    <Link
      to={`/spaces/${space.id}`}
      aria-current={active ? (inside ? 'true' : 'page') : undefined}
      data-glide-item
      data-glide={active ? '' : undefined}
      // Lencananya 24px, ikon menu 20px: jarak kirinya dikurangi supaya tetap sesumbu.
      className={cn(
        ITEM,
        'can-hover:gap-3 can-hover:px-2.5',
        active ? 'font-medium text-sky' : IDLE,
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

function SidebarLink({
  item,
  active,
  inside = false,
  pinned = false,
}: {
  item: NavItem;
  active: boolean;
  /** Lihat `TeamLink`. */
  inside?: boolean;
  /** Di luar jangkauan kapsul penanda, jadi latarnya digambar sendiri. */
  pinned?: boolean;
}) {
  const { t } = useTranslation();
  const { capabilities } = usePlatform();
  const Icon = item.icon;
  const badgeKey = unavailableBadgeKey(item, capabilities);
  return (
    <Link
      to={item.path}
      aria-current={active ? (inside ? 'true' : 'page') : undefined}
      data-glide-item
      data-glide={active ? '' : undefined}
      className={cn(
        ITEM,
        active ? 'font-medium text-sky' : IDLE,
        active && pinned && 'bg-sky-soft',
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <span className={LABEL}>{t(item.labelKey)}</span>
      {/* Keterangan "Aplikasi/Android" cukup untuk pembaca layar; halamannya sendiri menjelaskan. */}
      {badgeKey ? <span className="sr-only">({t(badgeKey)})</span> : null}
    </Link>
  );
}

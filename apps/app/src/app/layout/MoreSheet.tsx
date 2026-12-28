import {
  Badge,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@lazy-breaker/ui';
import { ChevronRight, Ellipsis, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { SpaceBadge, useMySpaces } from '@/features/spaces';
import { usePlatform } from '../use-platform';
import { activeTeamId, findActiveNavKey, navItems, unavailableBadgeKey } from './nav-items';

/** Lembar "Lainnya" di HP: timku, lalu menu yang tidak dibuka setiap hari. */
export function MoreSheet({
  triggerClassName,
  labelClassName,
}: {
  triggerClassName: string;
  labelClassName: string;
}) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { capabilities } = usePlatform();
  const activeKey = findActiveNavKey(pathname);
  const teamId = activeTeamId(pathname);
  const teams = useMySpaces()?.filter((s) => s.kind === 'team') ?? [];
  const items = navItems.filter((i) => i.mobile === 'more');

  return (
    <Sheet>
      <SheetTrigger className={triggerClassName}>
        <Ellipsis aria-hidden="true" strokeWidth={1.75} />
        <span className={labelClassName}>{t('nav.more')}</span>
      </SheetTrigger>
      <SheetContent>
        <SheetTitle>{t('nav.moreTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{t('nav.moreDescription')}</SheetDescription>
        <h3 id="more-teams" className="-mb-3 text-sm text-muted-foreground">
          {t('nav.teams')}
        </h3>
        <ul aria-labelledby="more-teams" className="divide-y border-b">
          {teams.map(({ space }) => (
            <Row
              key={space.id}
              to={`/spaces/${space.id}`}
              current={space.id === teamId}
              icon={<SpaceBadge space={space} size="sm" />}
              title={space.name}
            />
          ))}
          <Row
            to="/spaces"
            current={teamId === ''}
            icon={
              <Users aria-hidden="true" className="mx-0.5 size-5 shrink-0" strokeWidth={1.75} />
            }
            title={t('nav.newTeam')}
          />
        </ul>
        <ul className="-mt-4 divide-y">
          {items.map((item) => {
            const Icon = item.icon;
            const badgeKey = unavailableBadgeKey(item, capabilities);
            return (
              <Row
                key={item.key}
                to={item.path}
                current={item.key === activeKey}
                icon={
                  <Icon aria-hidden="true" className="mx-0.5 size-5 shrink-0" strokeWidth={1.75} />
                }
                title={t(item.labelKey)}
                note={t(`nav.descriptions.${item.key}`)}
                badge={badgeKey ? t(badgeKey) : undefined}
              />
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

function Row({
  to,
  current,
  icon,
  title,
  note,
  badge,
}: {
  to: string;
  current: boolean;
  icon: ReactNode;
  title: string;
  note?: string;
  badge?: string | undefined;
}) {
  return (
    <li>
      <SheetClose asChild>
        <Link
          to={to}
          aria-current={current ? 'page' : undefined}
          className="flex min-h-12 items-center gap-4 rounded-md py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {icon}
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium wrap-break-word">{title}</span>
            {note ? <span className="block text-sm text-muted-foreground">{note}</span> : null}
          </span>
          {badge ? <Badge variant="secondary">{badge}</Badge> : null}
          <ChevronRight
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
            strokeWidth={1.75}
          />
        </Link>
      </SheetClose>
    </li>
  );
}

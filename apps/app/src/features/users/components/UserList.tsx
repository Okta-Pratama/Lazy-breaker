import type { ManagedUser } from '@lazy-breaker/core';
import { cn, ROW_LINK_CLASS } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { RowArrow } from '@/shared/RowArrow';
import { useUserLabels } from '../lib/labels';
import { UserTags } from './UserTags';

/** Kolom baru muncul bila wadahnya cukup lebar; di HP cukup nama dan kapan terakhir masuk. */
const COLUMNS =
  '@[44rem]:grid @[44rem]:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_1.125rem]';

/** Satu baris per akun. */
export function UserList({ users }: { users: readonly ManagedUser[] }) {
  const { t } = useTranslation();
  const labels = useUserLabels();
  return (
    <div className="@container">
      {/* Tiap selnya sudah menyebut namanya sendiri untuk pembaca layar. */}
      <div
        aria-hidden="true"
        className={cn('hidden gap-4 pb-2 text-sm text-muted-foreground', COLUMNS)}
      >
        <span>{t('users.name')}</span>
        <span>{t('users.joined')}</span>
        <span>{t('users.lastSeen')}</span>
        <span>{t('users.today')}</span>
      </div>
      <ul className="divide-y border-y">
        {users.map((user) => (
          <li
            key={user.id}
            className={cn(
              'relative flex items-center gap-4 py-3',
              COLUMNS,
              user.disabled && 'text-muted-foreground',
            )}
          >
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {/* Foto orang lain memang tidak bisa dibaca admin, jadi selalu inisialnya. */}
              <ProfilePhoto path={null} name={user.name} className="size-10 text-sm" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link
                    to={`/settings/users/${user.id}`}
                    className={cn('leading-snug font-medium wrap-anywhere', ROW_LINK_CLASS)}
                  >
                    {user.name}
                  </Link>
                  <UserTags user={user} />
                </div>
                <p className="hidden text-sm wrap-anywhere text-muted-foreground @[44rem]:block">
                  {user.email}
                </p>
                <p className="text-sm text-muted-foreground @[44rem]:hidden">
                  {user.lastSignInAt
                    ? t('users.lastSeenLine', { when: labels.day(user.lastSignInAt, 'inline') })
                    : t('users.neverLine')}
                </p>
              </div>
            </div>
            <Cell name={t('users.joined')}>{labels.day(user.createdAt)}</Cell>
            <Cell name={t('users.lastSeen')}>
              {user.lastSignInAt ? labels.day(user.lastSignInAt) : t('users.when.never')}
            </Cell>
            <Cell name={t('users.today')}>{labels.today(user)}</Cell>
            <RowArrow />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Cell({ name, children }: { name: string; children: ReactNode }) {
  return (
    <p className="hidden text-sm tabular-nums @[44rem]:block">
      <span className="sr-only">{`${name}: `}</span>
      {children}
    </p>
  );
}

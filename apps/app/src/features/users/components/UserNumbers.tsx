import type { ManagedUserDetail } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import { useUserLabels } from '../lib/labels';

/** Kapan akunnya dibuat dan dipakai, serta jumlah pemakaian Asisten. */
export function UserNumbers({ user }: { user: ManagedUserDetail }) {
  const { t } = useTranslation();
  const labels = useUserLabels();
  const rows = [
    [t('users.joined'), labels.day(user.createdAt)],
    [
      t('users.lastSeen'),
      user.lastSignInAt ? labels.moment(user.lastSignInAt) : t('users.when.never'),
    ],
    [t('users.today'), labels.usage(user.photosToday, user.messagesToday)],
    [t('users.month'), labels.usage(user.photosMonth, user.messagesMonth)],
  ];
  return (
    <dl className="-mt-6 grid grid-flow-row gap-x-14 sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-2">
      {rows.map(([name, value]) => (
        <div
          key={name}
          className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-3"
        >
          <dt className="text-muted-foreground">{name}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

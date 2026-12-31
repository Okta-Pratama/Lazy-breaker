import { quotaChanges, type AdminAction, type ManagedUserDetail } from '@lazy-breaker/core';
import { ListRow, Section } from '@lazy-breaker/ui';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { useUserLabels } from '../lib/labels';

function describe(entry: AdminAction, t: TFunction): string[] {
  if (entry.action !== 'quota_set') return [t(`users.history.${entry.action}`)];
  const changes = quotaChanges(entry.detail);
  return changes.length === 0
    ? [t('users.history.quota_same')]
    : changes.map(({ part, from, to }) => t(`users.history.${part}`, { from, to }));
}

/** Siapa mengubah apa, dan kapan; yang terbaru di atas. */
export function UserHistory({ user }: { user: ManagedUserDetail }) {
  const { t } = useTranslation();
  const labels = useUserLabels();
  return (
    <Section id="user-history" title={t('users.history.title')}>
      {user.history.length === 0 ? (
        <p className="border-t py-3 text-muted-foreground">{t('users.history.none')}</p>
      ) : (
        <ul className="divide-y border-t">
          {user.history.map((entry) => (
            <ListRow
              key={entry.id}
              title={
                <span className="font-normal">
                  {describe(entry, t).map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              }
              note={
                entry.by
                  ? t('users.history.by', { when: labels.moment(entry.at), name: entry.by })
                  : labels.moment(entry.at)
              }
            />
          ))}
        </ul>
      )}
    </Section>
  );
}

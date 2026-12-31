import {
  LIMIT_RANGES,
  sameQuota,
  type ManagedUserDetail,
  type UserQuota,
} from '@lazy-breaker/core';
import { AdminError } from '@lazy-breaker/db';
import { Button, ListRow, Section, Switch } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { StepRow } from '@/shared/StepRow';
import { useUndoStore } from '@/shared/undo-store';
import { USERS_KEY } from '../lib/keys';

/** Jatah Asisten untuk satu orang; tanpa jatah khusus ia ikut yang berlaku untuk semua. */
export function UserQuotaForm({ user }: { user: ManagedUserDetail }) {
  const { t } = useTranslation();
  const { admin } = useData();
  const queryClient = useQueryClient();
  const show = useUndoStore((s) => s.show);
  const [quota, setQuota] = useState<UserQuota | null>(user.quota);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (next: UserQuota | null) => {
    setError(null);
    setQuota(next);
  };
  const save = async () => {
    setBusy(true);
    try {
      await admin.setQuota(user.id, quota);
      show({ message: t('users.quota.saved', { name: user.name }) });
      await queryClient.invalidateQueries({ queryKey: ['assistant-status'] });
      // Daftar jatah perorangan di Jatah Asisten.
      await queryClient.invalidateQueries({ queryKey: ['assistant-summary'] });
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
    } catch (e) {
      setError(t(`users.errors.${e instanceof AdminError ? e.reason : 'failed'}`));
    }
    setBusy(false);
  };
  return (
    <Section id="user-quota" title={t('users.quota.title')}>
      <ul className="divide-y border-y">
        <ListRow
          align="center"
          title={t('users.quota.own')}
          note={
            quota
              ? t('users.quota.ownNote')
              : t('users.quota.shared', {
                  photos: t('assistant.limits.photoCount', { count: user.shared.photosPerDay }),
                  messages: t('assistant.limits.messageCount', {
                    count: user.shared.messagesPerDay,
                  }),
                })
          }
          control={
            <Switch
              aria-label={t('users.quota.own')}
              checked={quota !== null}
              onCheckedChange={(own) => change(own ? (user.quota ?? user.shared) : null)}
            />
          }
        />
        {quota ? (
          <>
            <StepRow
              title={t('users.quota.photos')}
              value={quota.photosPerDay}
              range={LIMIT_RANGES.photosPerDay}
              onChange={(photosPerDay) => change({ ...quota, photosPerDay })}
            />
            <StepRow
              title={t('users.quota.messages')}
              value={quota.messagesPerDay}
              range={LIMIT_RANGES.messagesPerDay}
              onChange={(messagesPerDay) => change({ ...quota, messagesPerDay })}
            />
          </>
        ) : null}
      </ul>
      {error ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {sameQuota(quota, user.quota) ? null : (
        <div className="mt-4 flex justify-end">
          <Button className="max-sm:w-full" disabled={busy} onClick={() => void save()}>
            {t('users.quota.save')}
          </Button>
        </div>
      )}
    </Section>
  );
}

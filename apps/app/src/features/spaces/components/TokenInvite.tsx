import { Button, Skeleton } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { InviteConsent } from './InviteConsent';
import { spaceErrorMessage } from '../lib/errors';
import { useJoinSpace } from '../lib/use-join-space';

/** Pratinjau undangan dari token lalu layar persetujuan. */
export function TokenInvite({ token }: { token: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { spaces } = useData();
  const join = useJoinSpace();
  const [error, setError] = useState<string | null>(null);
  const preview = useQuery({
    queryKey: ['invite-preview', token],
    queryFn: () => spaces.previewInvite(token),
    retry: false,
  });

  if (preview.isPending) {
    return (
      <div aria-busy="true">
        <span className="sr-only">{t('spaces.accept.loading')}</span>
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (preview.isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{spaceErrorMessage(t, preview.error)}</p>
        <Button variant="outline" onClick={() => void preview.refetch()}>
          {t('spaces.accept.retry')}
        </Button>
      </div>
    );
  }
  const data = preview.data;
  if (!data) return <p role="alert">{t('spaces.accept.status.notFound')}</p>;
  if (data.status !== 'valid') {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="alert">{t(`spaces.accept.status.${data.status}`)}</p>
        {data.status === 'member' ? (
          <Button asChild>
            <Link to={`/spaces/${data.space_id}`}>{t('spaces.accept.open')}</Link>
          </Button>
        ) : null}
      </div>
    );
  }
  return (
    <InviteConsent
      spaceName={data.space_name}
      inviterName={data.inviter_name}
      role={data.role}
      busy={join.busy}
      error={error}
      onLater={() => void navigate('/spaces')}
      onJoin={() => {
        setError(null);
        void join
          .run(() => spaces.acceptInvite(token))
          .catch((e: unknown) => {
            setError(spaceErrorMessage(t, e));
          });
      }}
    />
  );
}

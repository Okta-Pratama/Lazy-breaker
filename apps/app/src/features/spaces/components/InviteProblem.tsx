import type { InvitePreview } from '@lazy-breaker/core';
import { EmptyState } from '@lazy-breaker/ui';
import { MailX } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

/**
 * Undangan yang tidak bisa dipakai: sebabnya, yang bisa dilakukan, dan jalan keluarnya. Dibuka dari
 * tautan di luar aplikasi, jadi tidak ada halaman sebelumnya untuk kembali.
 */
export function InviteProblem({
  status,
  spaceId,
}: {
  status: Exclude<InvitePreview['status'], 'valid'> | 'notFound';
  spaceId?: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const joined = status === 'member' && spaceId !== undefined;
  return (
    <div role="alert">
      <EmptyState
        icon={MailX}
        title={t(`spaces.accept.status.${status}.title`)}
        description={t(`spaces.accept.status.${status}.hint`)}
        action={{
          label: t(joined ? 'spaces.accept.open' : 'spaces.detail.back'),
          onClick: () => void navigate(joined ? `/spaces/${spaceId}` : '/focus'),
        }}
      />
    </div>
  );
}

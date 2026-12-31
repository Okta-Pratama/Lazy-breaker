import type { ManagedUser } from '@lazy-breaker/core';
import { Badge } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

/** Penanda di samping nama; akun biasa tanpa penanda. */
export function UserTags({ user }: { user: Pick<ManagedUser, 'admin' | 'disabled'> }) {
  const { t } = useTranslation();
  if (user.disabled) {
    return <Badge className="bg-destructive/12 text-destructive">{t('users.disabledTag')}</Badge>;
  }
  return user.admin ? <Badge>{t('users.adminTag')}</Badge> : null;
}

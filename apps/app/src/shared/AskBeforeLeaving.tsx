import { ConfirmDialog } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useBlocker } from 'react-router';

/** Bertanya dulu sebelum isian yang belum disimpan ditinggal. */
export function AskBeforeLeaving({
  when,
  hint,
}: {
  /** Ada perubahan yang belum disimpan. */
  when: boolean;
  hint: string;
}) {
  const { t } = useTranslation();
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when && currentLocation.pathname !== nextLocation.pathname,
  );
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      onOpenChange={(next) => {
        if (!next && blocker.state === 'blocked') blocker.reset();
      }}
      title={t('common.leave.title')}
      description={hint}
      confirmLabel={t('common.leave.confirm')}
      cancelLabel={t('common.leave.stay')}
      destructive
      onConfirm={() => {
        if (blocker.state === 'blocked') blocker.proceed();
      }}
    />
  );
}

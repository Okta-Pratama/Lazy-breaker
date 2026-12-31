import { Button } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';

/** Ke pengaturan pengingat, tempat semua yang muncul di sini diatur. */
export function ReminderSettingsLink({ back, onOpen }: { back: string; onOpen?: () => void }) {
  const { t } = useTranslation();
  const state: BackState = { back };
  return (
    <Button asChild variant="ghost" size="icon" className="-my-2 -mr-3 text-muted-foreground">
      <Link
        to="/settings/reminders"
        state={state}
        aria-label={t('notices.settings')}
        title={t('notices.settings')}
        {...(onOpen ? { onClick: onOpen } : {})}
      >
        <Settings2 aria-hidden="true" strokeWidth={1.75} />
      </Link>
    </Button>
  );
}

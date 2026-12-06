import { CloudOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnline } from '@/shared/use-online';
import { useSyncStatus } from '../data/hooks';

/** Banner tipis saat offline (09 §7). Offline itu normal: data tetap aman di perangkat. */
export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnline();
  const { state } = useSyncStatus();
  if (online && state !== 'offline') return null;
  return (
    <div
      role="status"
      aria-label={t('sync.banner.label')}
      className="flex items-center gap-2 border-b bg-secondary px-4 py-1.5 text-xs text-secondary-foreground"
    >
      <CloudOff aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
      <span>{t('sync.banner.text')}</span>
    </div>
  );
}

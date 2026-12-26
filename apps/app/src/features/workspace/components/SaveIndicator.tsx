import { cn } from '@lazy-breaker/ui';
import {
  Cloud,
  CloudAlert,
  CloudOff,
  HardDrive,
  LoaderCircle,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SaveStatus } from '../lib/use-whiteboard-session';

const ICONS: Record<SaveStatus, LucideIcon> = {
  saved: Cloud,
  saving: LoaderCircle,
  local: HardDrive,
  offline: CloudOff,
  pending: HardDrive,
  error: CloudAlert,
  unsaved: TriangleAlert,
};

/** Status simpan editor (06 §5); teks disembunyikan di layar sempit, tetap dibaca pembaca layar. */
export function SaveIndicator({ status }: { status: SaveStatus }) {
  const { t } = useTranslation();
  const Icon = ICONS[status];
  return (
    <span
      role="status"
      className={cn(
        'flex items-center gap-1.5 px-1 text-xs text-muted-foreground',
        (status === 'error' || status === 'unsaved') && 'text-destructive',
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn('size-4', status === 'saving' && 'animate-spin motion-reduce:animate-none')}
      />
      <span className="sr-only sm:not-sr-only">{t(`workspace.editor.status.${status}`)}</span>
    </span>
  );
}

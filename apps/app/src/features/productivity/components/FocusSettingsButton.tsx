import { Button, Menu, MenuContent, MenuItem, MenuTrigger } from '@lazy-breaker/ui';
import { Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { ActiveSpace } from '@/features/spaces';
import type { BackState } from '@/shared/use-back-to';
import type { FocusView } from '../lib/views';

/**
 * Membuka pengaturan bagian yang sedang dilihat. Ruang tim punya pengaturannya sendiri, jadi di sana
 * tombolnya menawarkan dua tujuan.
 */
export function FocusSettingsButton({
  active,
  view,
  back,
}: {
  active: ActiveSpace | undefined;
  view: FocusView;
  /** Alamat tab yang sedang dibuka. */
  back: string;
}) {
  const { t } = useTranslation();
  const state: BackState = { back };
  const [to, label] =
    view === 'schedule'
      ? ['/settings/schedule', t('schedule.settings.link')]
      : ['/settings/productivity', t('focus.settings.link')];
  const icon = <Settings2 aria-hidden="true" className="size-5" strokeWidth={1.75} />;
  const look = 'max-sm:-mr-3 max-sm:border-transparent max-sm:bg-transparent';
  if (active?.kind !== 'team') {
    return (
      <Button asChild variant="outline" size="icon" className={look}>
        <Link to={to} state={state} aria-label={label}>
          {icon}
        </Link>
      </Button>
    );
  }
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={look}
          aria-label={t('focus.settings.menu')}
        >
          {icon}
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem asChild>
          <Link to={`/spaces/${active.space.id}/settings`} state={state}>
            <span className="truncate">
              {t('focus.settings.ofSpace', { name: active.space.name })}
            </span>
          </Link>
        </MenuItem>
        <MenuItem asChild>
          <Link to={to} state={state}>
            {label}
          </Link>
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

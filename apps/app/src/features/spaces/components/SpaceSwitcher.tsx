import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { Check, ChevronsUpDown, Settings2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useActiveSpace, useMySpaces, useSpaceName } from '../lib/hooks';
import { SpaceBadge } from './SpaceBadge';

/** Pemilih ruang di header Produktif & Workspace (11-fitur-tim §8). */
export function SpaceSwitcher() {
  const { t } = useTranslation();
  const spaces = useMySpaces();
  const active = useActiveSpace();
  const nameOf = useSpaceName();
  const [open, setOpen] = useState(false);
  // Belum punya ruang tim → tidak ada yang perlu dipilih (About #154). Ruang tim dibuat dari menu
  // Ruang Tim.
  if (!spaces || !active || spaces.length <= 1) return null;

  return (
    <>
      <Button
        variant="outline"
        className="max-w-56"
        aria-label={t('spaces.switcher.label', { name: nameOf(active) })}
        onClick={() => setOpen(true)}
      >
        <SpaceBadge space={active.space} size="sm" />
        <span className="truncate">{nameOf(active)}</span>
        <ChevronsUpDown aria-hidden="true" className="opacity-60" strokeWidth={1.75} />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="mx-auto w-full max-w-lg">
          <SheetTitle>{t('spaces.switcher.title')}</SheetTitle>
          <SheetDescription>{t('spaces.switcher.description')}</SheetDescription>
          <ul className="mt-2 flex flex-col gap-1">
            {spaces.map((s) => {
              const current = s.space.id === active.space.id;
              return (
                <li key={s.space.id}>
                  <button
                    type="button"
                    aria-current={current ? 'true' : undefined}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
                    onClick={() => {
                      active.setActive(s.space.id);
                      setOpen(false);
                    }}
                  >
                    <SpaceBadge space={s.space} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{nameOf(s)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {t(`spaces.roles.${s.role}`)}
                      </span>
                    </span>
                    {current ? (
                      <Check aria-label={t('spaces.switcher.current')} strokeWidth={1.75} />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <Button asChild variant="ghost" className="mt-2 self-start">
            <Link to="/spaces" onClick={() => setOpen(false)}>
              <Settings2 aria-hidden="true" strokeWidth={1.75} />
              {t('spaces.switcher.manage')}
            </Link>
          </Button>
        </SheetContent>
      </Sheet>
    </>
  );
}

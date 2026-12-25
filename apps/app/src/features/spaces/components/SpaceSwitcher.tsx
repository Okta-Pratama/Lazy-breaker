import { parseInviteToken } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetTitle, TextField, cn } from '@lazy-breaker/ui';
import { Check, ChevronsUpDown, Link2, Plus } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useActiveSpace, useMemberCounts, useMySpaces, useSpaceName } from '../lib/hooks';
import { CreateSpaceSheet } from './CreateSpaceSheet';
import { SpaceBadge } from './SpaceBadge';

/** `/focus?spaces=1`: tautan lama `/spaces` langsung membuka daftar ruang. */
const OPEN_PARAM = 'spaces';

/**
 * Pemilih ruang di kepala Produktif: pindah ruang, buat ruang tim, atau gabung lewat tautan. Selalu
 * tampil (juga saat baru punya Ruang Pribadi) karena sejak About #166 inilah satu-satunya pintu ke
 * ruang tim.
 */
export function SpaceSwitcher({ className }: { className?: string }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const spaces = useMySpaces();
  const active = useActiveSpace();
  const counts = useMemberCounts();
  const nameOf = useSpaceName();
  const [opened, setOpened] = useState(false);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const open = opened || params.has(OPEN_PARAM);
  if (!spaces || !active) return null;

  const close = () => {
    setOpened(false);
    setJoining(false);
    if (params.has(OPEN_PARAM)) {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(OPEN_PARAM);
          return next;
        },
        { replace: true },
      );
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className={cn(
          'justify-start sm:max-w-72',
          // HP: tulisan kecil di bawah judul, bukan kotak selebar layar. `after`: bidang sentuh 44px.
          'max-sm:h-auto max-sm:max-w-full max-sm:gap-1 max-sm:justify-self-start max-sm:rounded-sm max-sm:border-0 max-sm:p-0 max-sm:whitespace-normal max-sm:text-muted-foreground max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-3 max-sm:hover:bg-transparent',
          className,
        )}
        aria-label={t('spaces.switcher.label', { name: nameOf(active) })}
        onClick={() => setOpened(true)}
      >
        <span className="contents max-sm:hidden">
          <SpaceBadge space={active.space} size="sm" />
        </span>
        <span className="min-w-0 text-left max-sm:wrap-break-word sm:flex-1 sm:truncate">
          {nameOf(active)}
        </span>
        <ChevronsUpDown
          aria-hidden="true"
          className="opacity-60 max-sm:size-4"
          strokeWidth={1.75}
        />
      </Button>
      <Sheet open={open} onOpenChange={(next) => (next ? setOpened(true) : close())}>
        <SheetContent aria-describedby={undefined}>
          <SheetTitle>{t('spaces.switcher.title')}</SheetTitle>
          <ul className="-mx-3 -mt-2 flex flex-col gap-1">
            {spaces.map((s) => {
              const current = s.space.id === active.space.id;
              return (
                <li key={s.space.id}>
                  <button
                    type="button"
                    aria-current={current ? 'true' : undefined}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors duration-150 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring',
                      current && 'bg-secondary',
                    )}
                    onClick={() => {
                      active.setActive(s.space.id);
                      close();
                    }}
                  >
                    <SpaceBadge space={s.space} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium wrap-break-word">{nameOf(s)}</span>
                      <span className="block text-xs text-muted-foreground">
                        {s.kind === 'personal'
                          ? t('spaces.switcher.onlyYou')
                          : t('spaces.list.memberCount', { count: counts?.get(s.space.id) ?? 1 })}
                      </span>
                    </span>
                    {current ? (
                      <Check aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-col gap-2 border-t pt-5">
            <Button
              variant="outline"
              onClick={() => {
                close();
                setCreating(true);
              }}
            >
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('spaces.create.action')}
            </Button>
            {joining ? (
              <JoinByLink
                onOpen={(token) => {
                  close();
                  void navigate(`/invite/${token}`);
                }}
              />
            ) : (
              <Button variant="ghost" onClick={() => setJoining(true)}>
                <Link2 aria-hidden="true" strokeWidth={1.75} />
                {t('spaces.join.action')}
              </Button>
            )}
          </div>
        </SheetContent>
      </Sheet>
      <CreateSpaceSheet
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          active.setActive(id);
          void navigate('/focus?view=team');
        }}
      />
    </>
  );
}

function JoinByLink({ onOpen }: { onOpen: (token: string) => void }) {
  const { t } = useTranslation();
  const [link, setLink] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    const token = parseInviteToken(link);
    if (token) onOpen(token);
    else setError(t(link.trim() ? 'spaces.join.invalid' : 'spaces.join.missing'));
  };

  return (
    <form noValidate onSubmit={submit} className="mt-2 flex flex-col gap-4">
      <TextField
        label={t('spaces.join.label')}
        value={link}
        autoFocus
        error={error ?? undefined}
        onChange={(e) => {
          setLink(e.target.value);
          setError(null);
        }}
      />
      <Button type="submit">{t('spaces.join.submit')}</Button>
    </form>
  );
}

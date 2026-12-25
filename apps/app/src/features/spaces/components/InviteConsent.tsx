import type { SpaceRole } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { Eye, LogOut, ShieldCheck, Timer } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SheetActions } from '@/shared/SheetActions';

/**
 * Layar persetujuan sebelum bergabung (11-fitur-tim §6, UU PDP): apa yang dicatat, siapa yang
 * melihat, apa yang tidak pernah dibagikan, dan cara berhenti. Tombol Bergabung baru aktif
 * setelah kotak persetujuan dicentang.
 */
export function InviteConsent({
  spaceName,
  inviterName,
  role,
  busy,
  error,
  onJoin,
  onLater,
}: {
  spaceName: string;
  inviterName: string;
  role: SpaceRole;
  busy: boolean;
  error: string | null;
  onJoin: () => void;
  onLater: () => void;
}) {
  const { t } = useTranslation();
  const [agreed, setAgreed] = useState(false);
  const checkboxId = useId();
  const roleName = t(`spaces.roles.${role}`);
  const points = [
    { icon: Timer, text: t('spaces.accept.consentWhat') },
    { icon: Eye, text: t('spaces.accept.consentWho') },
    { icon: ShieldCheck, text: t('spaces.accept.consentNever') },
    { icon: LogOut, text: t('spaces.accept.consentStop') },
  ];
  return (
    <div className="flex flex-col gap-6">
      <p className="text-base">
        {inviterName
          ? t('spaces.accept.summary', { inviter: inviterName, space: spaceName, role: roleName })
          : t('spaces.accept.summaryNoInviter', { space: spaceName, role: roleName })}
      </p>
      <section aria-labelledby={`${checkboxId}-title`}>
        <h2 id={`${checkboxId}-title`} className="text-base font-semibold tracking-tight">
          {t('spaces.accept.consentTitle')}
        </h2>
        <ul className="mt-2 divide-y border-b">
          {points.map(({ icon: Icon, text }) => (
            <li key={text} className="flex gap-4 py-4 text-sm">
              <Icon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
              <span>{text}</span>
            </li>
          ))}
        </ul>
        <label
          htmlFor={checkboxId}
          className="mt-2 flex min-h-12 cursor-pointer items-center gap-4 text-sm font-medium"
        >
          <input
            id={checkboxId}
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
          />
          {t('spaces.accept.agree')}
        </label>
      </section>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <SheetActions>
        <Button variant="outline" onClick={onLater}>
          {t('spaces.accept.later')}
        </Button>
        <Button disabled={!agreed || busy} onClick={onJoin}>
          {busy ? t('spaces.accept.joining') : t('spaces.accept.join')}
        </Button>
      </SheetActions>
    </div>
  );
}

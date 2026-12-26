import {
  assignableRoles,
  inviteLink,
  isInviteWaiting,
  type CreatedInvite,
  type SpaceInviteRow,
  type SpaceRole,
} from '@lazy-breaker/core';
import { Button, ListRow, Skeleton, TextField } from '@lazy-breaker/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Share2, X } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { SelectField } from '@/shared/SelectField';
import { useUndoStore } from '@/shared/undo-store';
import { spaceErrorMessage } from '../lib/errors';
import { useShortDate } from '../lib/use-short-date';

const EMAIL = /^\S+@\S+\.\S+$/;

/** Pemilik tidak pernah lewat undangan, hanya lewat serah terima. */
type InviteRole = Exclude<SpaceRole, 'owner'>;

interface Created {
  invite: CreatedInvite;
  email: string | null;
}

/** Undang anggota lewat tautan atau email, lalu undangan yang belum diterima (11-fitur-tim §3.2). */
export function InviteSection({
  spaceId,
  spaceName,
  myRole,
}: {
  spaceId: string;
  spaceName: string;
  myRole: SpaceRole;
}) {
  const { t } = useTranslation();
  const { spaces } = useData();
  const queryClient = useQueryClient();
  const [created, setCreated] = useState<Created | null>(null);
  const queryKey = ['space-invites', spaceId];
  const invites = useQuery({
    queryKey,
    queryFn: () => spaces.listInvites(spaceId),
    retry: false,
  });

  return (
    <section aria-label={t('spaces.invite.title')} className="flex flex-col gap-10">
      {created ? (
        <Ready created={created} spaceName={spaceName} onAgain={() => setCreated(null)} />
      ) : (
        <InviteForm
          roles={assignableRoles(myRole).filter((r): r is InviteRole => r !== 'owner')}
          onSubmit={async (role, email) => {
            const invite = await spaces.createInvite({ spaceId, role, email });
            setCreated({ invite, email });
            await queryClient.invalidateQueries({ queryKey });
          }}
        />
      )}
      <Waiting
        invites={invites.data}
        failed={invites.isError}
        onRevoke={async (id) => {
          await spaces.revokeInvite(id);
          await queryClient.invalidateQueries({ queryKey });
        }}
      />
    </section>
  );
}

function InviteForm({
  roles,
  onSubmit,
}: {
  roles: readonly InviteRole[];
  onSubmit: (role: InviteRole, email: string | null) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [role, setRole] = useState<InviteRole>('editor');
  const [email, setEmail] = useState('');
  const [badEmail, setBadEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const address = email.trim();
    const bad = address !== '' && !EMAIL.test(address);
    setBadEmail(bad);
    setError(null);
    if (bad) return;
    setBusy(true);
    try {
      await onSubmit(role, address || null);
    } catch (err) {
      setError(spaceErrorMessage(t, err));
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-6">
      <div>
        <SelectField
          label={t('spaces.invite.role')}
          value={role}
          onChange={(v) => setRole(roles.find((r) => r === v) ?? 'editor')}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {t(`spaces.roles.${r}`)}
            </option>
          ))}
        </SelectField>
        {/* Di luar pilihannya: di HP kalimat ini terpotong bila ikut di dalam kotak pilihan. */}
        <p className="mt-2 text-sm text-muted-foreground">{t(`spaces.roleHints.${role}`)}</p>
      </div>
      <TextField
        type="email"
        autoComplete="off"
        label={t('spaces.invite.email')}
        hint={t('spaces.invite.emailHint')}
        value={email}
        error={badEmail ? t('auth.validation.email') : null}
        onChange={(e) => {
          setEmail(e.target.value);
          setBadEmail(false);
        }}
      />
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? t('spaces.invite.creating') : t('spaces.invite.create')}
      </Button>
    </form>
  );
}

/** Undangan sudah jadi: tinggal dikirim. Menggantikan formulirnya supaya langkah berikutnya jelas. */
function Ready({
  created: { invite, email },
  spaceName,
  onAgain,
}: {
  created: Created;
  spaceName: string;
  onAgain: () => void;
}) {
  const { t } = useTranslation();
  const shortDate = useShortDate();
  const [copied, setCopied] = useState(false);
  const link = inviteLink(window.location.origin, invite.token);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const share = async () => {
    try {
      await navigator.share({ text: t('spaces.invite.shareText', { name: spaceName }), url: link });
    } catch {
      // Dibatalkan pengguna: tidak perlu pesan.
    }
  };

  return (
    <div className="flex flex-col items-start gap-4">
      <p className="text-sm">
        {email
          ? t('spaces.invite.emailCreated', { email })
          : t('spaces.invite.once', { date: shortDate(invite.expires_at) })}
      </p>
      <TextField
        readOnly
        autoFocus
        className="w-full"
        label={t('spaces.invite.link')}
        value={link}
        onFocus={(e) => e.target.select()}
      />
      <div className="flex w-full flex-wrap gap-2 max-sm:*:flex-1">
        <Button onClick={() => void copy()}>
          {copied ? (
            <Check aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <Copy aria-hidden="true" strokeWidth={1.75} />
          )}
          <span aria-live="polite">
            {t(copied ? 'spaces.invite.copied' : 'spaces.invite.copy')}
          </span>
        </Button>
        {typeof navigator.share === 'function' ? (
          <Button variant="outline" onClick={() => void share()}>
            <Share2 aria-hidden="true" strokeWidth={1.75} />
            {t('spaces.invite.share')}
          </Button>
        ) : null}
      </div>
      <Button variant="link" size="link" onClick={onAgain}>
        {t('spaces.invite.again')}
      </Button>
    </div>
  );
}

function Waiting({
  invites,
  failed,
  onRevoke,
}: {
  invites: SpaceInviteRow[] | undefined;
  failed: boolean;
  onRevoke: (id: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const show = useUndoStore((s) => s.show);
  const shortDate = useShortDate();
  const [error, setError] = useState<string | null>(null);
  const waiting = invites?.filter((inv) => isInviteWaiting(inv, new Date()));

  const revoke = async (id: string) => {
    setError(null);
    try {
      await onRevoke(id);
      show({ message: t('spaces.invite.revoked') });
    } catch (err) {
      setError(spaceErrorMessage(t, err));
    }
  };

  return (
    <div>
      <h3 className="font-semibold">{t('spaces.invite.active')}</h3>
      {failed ? (
        <p className="mt-1 text-sm text-muted-foreground">{t('spaces.invite.offline')}</p>
      ) : waiting === undefined ? (
        <Skeleton className="mt-2 h-12 w-full" />
      ) : waiting.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{t('spaces.invite.none')}</p>
      ) : (
        <ul className="divide-y">
          {waiting.map((inv) => {
            const who = inv.email ?? t('spaces.invite.linkInvite');
            return (
              <ListRow
                key={inv.id}
                title={<span className="wrap-anywhere">{who}</span>}
                note={[
                  t(`spaces.roles.${inv.role}`),
                  t('spaces.invite.expires', { date: shortDate(inv.expires_at) }),
                  ...(inv.used_count > 0
                    ? [t('spaces.invite.uses', { count: inv.used_count })]
                    : []),
                ].join(', ')}
                control={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="-mr-3 text-muted-foreground"
                    aria-label={t('spaces.invite.revoke', { name: who })}
                    onClick={() => void revoke(inv.id)}
                  >
                    <X aria-hidden="true" strokeWidth={1.75} />
                  </Button>
                }
              />
            );
          })}
        </ul>
      )}
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

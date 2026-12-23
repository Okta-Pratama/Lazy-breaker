import {
  assignableRoles,
  inviteLink,
  type CreatedInvite,
  type SpaceRole,
} from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Link2, Mail, Share2, X } from 'lucide-react';
import { useMemo, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { spaceErrorMessage } from '../lib/errors';
import { SelectField } from '@/shared/SelectField';

/** Undang anggota lewat tautan atau email + daftar undangan aktif (11-fitur-tim §3.2). */
export function InviteSection({
  spaceId,
  spaceName,
  myRole,
}: {
  spaceId: string;
  spaceName: string;
  myRole: SpaceRole;
}) {
  const { t, i18n } = useTranslation();
  const { spaces } = useData();
  const queryClient = useQueryClient();
  const roles = assignableRoles(myRole);
  const [role, setRole] = useState<SpaceRole>('editor');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [created, setCreated] = useState<{ invite: CreatedInvite; email: string | null } | null>(
    null,
  );
  const invites = useQuery({
    queryKey: ['space-invites', spaceId],
    queryFn: () => spaces.listInvites(spaceId),
    retry: false,
  });
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }),
    [i18n.language],
  );
  const link = created ? inviteLink(window.location.origin, created.invite.token) : '';

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (role === 'owner') return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const trimmed = email.trim();
      const invite = await spaces.createInvite({ spaceId, role, email: trimmed || null });
      setCreated({ invite, email: trimmed || null });
      setEmail('');
      await queryClient.invalidateQueries({ queryKey: ['space-invites', spaceId] });
    } catch (err) {
      setError(spaceErrorMessage(t, err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNotice(t('spaces.invite.copied'));
    } catch {
      setNotice(null);
    }
  };

  const share = async () => {
    try {
      await navigator.share({ text: t('spaces.invite.shareText', { name: spaceName }), url: link });
    } catch {
      // Dibatalkan pengguna: tidak perlu pesan.
    }
  };

  const revoke = async (inviteId: string) => {
    try {
      await spaces.revokeInvite(inviteId);
      setNotice(t('spaces.invite.revoked'));
      await queryClient.invalidateQueries({ queryKey: ['space-invites', spaceId] });
    } catch (err) {
      setError(spaceErrorMessage(t, err));
    }
  };

  return (
    <section aria-labelledby="invite-title" className="rounded-lg border bg-card p-5">
      <h2 id="invite-title" className="text-[17px] font-semibold tracking-tight">
        {t('spaces.invite.title')}
      </h2>
      <form onSubmit={(e) => void submit(e)} className="mt-3 flex flex-wrap items-end gap-3">
        <SelectField
          label={t('spaces.invite.role')}
          value={role}
          onChange={(v) => setRole(v as SpaceRole)}
        >
          {roles.map((r) => (
            <option key={r} value={r}>
              {t(`spaces.roles.${r}`)} · {t(`spaces.roleHints.${r}`)}
            </option>
          ))}
        </SelectField>
        <TextField
          className="min-w-56 flex-1"
          type="email"
          autoComplete="off"
          label={t('spaces.invite.email')}
          hint={t('spaces.invite.emailHint')}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Button type="submit" disabled={busy}>
          {busy ? t('spaces.invite.creating') : t('spaces.invite.create')}
        </Button>
      </form>
      {error ? (
        <p role="alert" className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}

      {created ? (
        <div className="mt-4 rounded-lg bg-secondary p-3">
          <p className="text-sm">
            {created.email
              ? t('spaces.invite.emailCreated', { email: created.email })
              : t('spaces.invite.once')}
          </p>
          <label className="mt-2 flex flex-col gap-1 text-sm font-medium">
            {t('spaces.invite.link')}
            <input
              readOnly
              value={link}
              onFocus={(e) => e.target.select()}
              className="h-10 rounded-md border border-input bg-card px-3 font-mono text-xs"
            />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void copy()}>
              <Copy aria-hidden="true" strokeWidth={1.75} />
              {t('spaces.invite.copy')}
            </Button>
            {typeof navigator.share === 'function' ? (
              <Button size="sm" variant="outline" onClick={() => void share()}>
                <Share2 aria-hidden="true" strokeWidth={1.75} />
                {t('spaces.invite.share')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      {notice ? (
        <p role="status" className="mt-3 text-sm text-muted-foreground">
          {notice}
        </p>
      ) : null}

      <h3 className="mt-5 text-sm font-semibold">{t('spaces.invite.active')}</h3>
      {invites.isError ? (
        <p className="mt-1 text-sm text-muted-foreground">{t('spaces.detail.offline')}</p>
      ) : invites.data && invites.data.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">{t('spaces.invite.none')}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {(invites.data ?? []).map((inv) => (
            <li key={inv.id} className="flex flex-wrap items-center gap-2 text-sm">
              {inv.email ? (
                <Mail aria-hidden="true" className="size-4" strokeWidth={1.75} />
              ) : (
                <Link2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
              )}
              <span className="font-medium">{inv.email ?? t('spaces.invite.linkInvite')}</span>
              <span className="text-muted-foreground">
                {t(`spaces.roles.${inv.role}`)} ·{' '}
                {t('spaces.invite.expires', { date: dateFormat.format(new Date(inv.expires_at)) })}
                {inv.max_uses
                  ? ` · ${t('spaces.invite.uses', { used: inv.used_count, max: inv.max_uses })}`
                  : ''}
              </span>
              <Button
                size="sm"
                variant="ghost"
                className="ml-auto"
                onClick={() => void revoke(inv.id)}
              >
                <X aria-hidden="true" strokeWidth={1.75} />
                {t('spaces.invite.revoke')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

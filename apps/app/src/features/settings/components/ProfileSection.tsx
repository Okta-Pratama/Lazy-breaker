import type { RowOf } from '@lazy-breaker/core';
import { blobToDataUrl } from '@lazy-breaker/db';
import { Button, Card, CardContent, CardHeader, CardTitle, TextField } from '@lazy-breaker/ui';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useFormField } from '@/shared/use-form-field';
import { resizePhoto } from '../lib/resize-photo';

/** Foto profil: gambar dari Storage, atau huruf depan nama bila belum ada / sedang offline. */
function Photo({ path, name }: { path: string | null; name: string }) {
  const { avatars } = useData();
  const photo = useQuery({
    queryKey: ['avatar', path],
    queryFn: async () => blobToDataUrl(await avatars.download(path ?? ''), 'image/jpeg'),
    enabled: path !== null,
    staleTime: Infinity,
  });
  const url = path === null ? undefined : photo.data;
  return (
    <span
      aria-hidden="true"
      className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-xl font-semibold"
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        name.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}

export function ProfileSection({ profile }: { profile: RowOf<'profiles'> }) {
  const { t } = useTranslation();
  const { avatars, session } = useData();
  const repo = useRepository('profiles');
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const saved = profile.display_name ?? '';
  const name = useFormField(
    (v) => (v.trim().length >= 1 && v.trim().length <= 60 ? null : t('auth.validation.name')),
    saved,
  );
  if (!repo || !session) return null;

  async function run(action: () => Promise<void>, ok: string, failed: string) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
      setMessage({ ok: true, text: ok });
    } catch (error) {
      console.warn('Profil gagal disimpan', error);
      setMessage({ ok: false, text: failed });
    } finally {
      setBusy(false);
    }
  }

  const changePhoto = (photo: Blob | null) =>
    run(
      async () => {
        const old = profile.avatar_path;
        const path = photo ? await avatars.upload(session.userId, await resizePhoto(photo)) : null;
        await repo.update(profile.id, { avatar_path: path });
        // Foto lama sudah tidak dipakai; bila gagal dihapus, pembersih file server mengambilnya.
        if (old) await avatars.remove(old).catch(() => undefined);
      },
      t(photo ? 'account.photo.saved' : 'account.photo.removed'),
      t('account.photo.failed'),
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.profile')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <Photo path={profile.avatar_path} name={saved} />
          <div className="flex flex-wrap gap-2">
            <input
              ref={input}
              type="file"
              accept="image/*"
              hidden
              aria-label={t('account.photo.choose')}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void changePhoto(file);
              }}
            />
            <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}>
              {t(profile.avatar_path ? 'account.photo.change' : 'account.photo.add')}
            </Button>
            {profile.avatar_path ? (
              <Button variant="ghost" disabled={busy} onClick={() => void changePhoto(null)}>
                {t('account.photo.remove')}
              </Button>
            ) : null}
          </div>
        </div>
        <form
          noValidate
          className="flex flex-col gap-3"
          onSubmit={(e: SyntheticEvent) => {
            e.preventDefault();
            name.touch();
            if (!name.valid) return;
            void run(
              async () => {
                await repo.update(profile.id, { display_name: name.value.trim() });
              },
              t('account.nameSaved'),
              t('auth.errors.unknown'),
            );
          }}
        >
          <TextField
            label={t('auth.fields.name')}
            autoComplete="nickname"
            maxLength={60}
            error={name.error}
            {...name.inputProps}
          />
          <Button
            type="submit"
            className="self-start"
            disabled={busy || name.value.trim() === saved}
          >
            {t('account.saveName')}
          </Button>
        </form>
        {message ? (
          <p
            role={message.ok ? 'status' : 'alert'}
            className={message.ok ? 'text-sm font-medium' : 'text-sm text-destructive'}
          >
            {message.text}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

import { COVERS, type Cover, type RowOf } from '@lazy-breaker/core';
import { Button, cn, Sheet, SheetContent, SheetHeader, Switch, TextField } from '@lazy-breaker/ui';
import { Image } from 'lucide-react';
import { useId, useRef, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { COVER_CLASS } from '@/shared/cover';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { resizePhoto } from '../lib/resize-photo';

const BIO_MAX = 240;

export function EditProfileSheet({
  profile,
  open,
  onOpenChange,
}: {
  profile: RowOf<'profiles'>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent desktop="right" aria-describedby={undefined}>
        <SheetHeader closeLabel={t('common.close')}>{t('profile.edit')}</SheetHeader>
        {/* Isi sheet dilepas saat tertutup, jadi formulirnya selalu mulai dari yang tersimpan. */}
        <EditForm profile={profile} onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}

function EditForm({ profile, onDone }: { profile: RowOf<'profiles'>; onDone: () => void }) {
  const { t } = useTranslation();
  const repo = useRepository('profiles');
  const [cover, setCover] = useState<Cover>(profile.cover);
  const [name, setName] = useState(profile.display_name ?? '');
  const [headline, setHeadline] = useState(profile.headline ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [showStats, setShowStats] = useState(profile.show_stats);
  const [nameError, setNameError] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const bioId = useId();

  const save = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (!repo) return;
    if (name.trim() === '') {
      setNameError(t('auth.validation.name'));
      return;
    }
    try {
      await repo.update(profile.id, {
        cover,
        display_name: name.trim(),
        headline: headline.trim() || null,
        bio: bio.trim() || null,
        show_stats: showStats,
      });
      onDone();
    } catch (error) {
      console.warn('Profil gagal disimpan', error);
      setFailed(true);
    }
  };

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={(e) => void save(e)}>
      <PhotoField profile={profile} name={name} />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('profile.cover')}</legend>
        <div className="grid grid-cols-4 gap-2.5">
          {COVERS.map((option) => (
            <label
              key={option}
              className={cn(
                'h-12 cursor-pointer rounded-md ring-offset-2 ring-offset-popover transition-shadow duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                COVER_CLASS[option],
                option === 'paper' && 'border',
                cover === option && 'ring-2 ring-foreground',
              )}
            >
              <input
                type="radio"
                name="profile-cover"
                value={option}
                checked={cover === option}
                onChange={() => setCover(option)}
                className="sr-only"
              />
              <span className="sr-only">{t(`profile.covers.${option}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField
        label={t('profile.name')}
        autoComplete="nickname"
        maxLength={60}
        value={name}
        error={nameError}
        onChange={(e) => {
          setName(e.target.value);
          setNameError(null);
        }}
      />
      <TextField
        label={t('profile.headline')}
        placeholder={t('profile.headlineHint')}
        maxLength={60}
        value={headline}
        onChange={(e) => setHeadline(e.target.value)}
      />
      <div className="flex flex-col gap-2">
        <label htmlFor={bioId} className="text-sm font-medium">
          {t('profile.bio')}
        </label>
        <textarea
          id={bioId}
          aria-describedby={`${bioId}-left`}
          rows={3}
          maxLength={BIO_MAX}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="rounded-md border border-input bg-card p-3 text-base outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        />
        <p id={`${bioId}-left`} className="text-xs text-muted-foreground">
          {t('profile.bioLeft', { count: BIO_MAX - bio.length })}
        </p>
      </div>
      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border bg-card px-4 py-2.5">
        <span className="min-w-0">
          <span className="block text-sm font-medium">{t('profile.showStats')}</span>
          <span className="block text-xs text-muted-foreground">{t('profile.showStatsHint')}</span>
        </span>
        <Switch
          checked={showStats}
          aria-label={t('profile.showStats')}
          onCheckedChange={setShowStats}
        />
      </label>
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t('profile.saveFailed')}
        </p>
      ) : null}
      <Button type="submit" size="lg">
        {t('profile.save')}
      </Button>
    </form>
  );
}

/** Foto langsung disimpan saat dipilih: berkasnya diunggah, jadi tidak bisa ikut tombol Simpan. */
function PhotoField({ profile, name }: { profile: RowOf<'profiles'>; name: string }) {
  const { t } = useTranslation();
  const { avatars, session } = useData();
  const repo = useRepository('profiles');
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const change = async (photo: Blob | null) => {
    if (!repo || !session) return;
    setBusy(true);
    setMessage(null);
    try {
      const old = profile.avatar_path;
      const path = photo ? await avatars.upload(session.userId, await resizePhoto(photo)) : null;
      await repo.update(profile.id, { avatar_path: path });
      // Foto lama sudah tidak dipakai; bila gagal dihapus, pembersih file server mengambilnya.
      if (old) await avatars.remove(old).catch(() => undefined);
      setMessage({ ok: true, text: t(photo ? 'account.photo.saved' : 'account.photo.removed') });
    } catch (error) {
      console.warn('Foto profil gagal disimpan', error);
      setMessage({ ok: false, text: t('account.photo.failed') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <ProfilePhoto path={profile.avatar_path} name={name} className="size-16 text-base" />
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          aria-label={t('account.photo.choose')}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void change(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Image aria-hidden="true" strokeWidth={1.75} />
          {t(profile.avatar_path ? 'account.photo.change' : 'account.photo.add')}
        </Button>
        {profile.avatar_path ? (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void change(null)}>
            {t('account.photo.remove')}
          </Button>
        ) : null}
      </div>
      {message ? (
        <p
          role={message.ok ? 'status' : 'alert'}
          className={cn('mt-2 text-sm', message.ok ? 'text-muted-foreground' : 'text-destructive')}
        >
          {message.text}
        </p>
      ) : null}
    </div>
  );
}

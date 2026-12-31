import { useLiveRows } from '@lazy-breaker/db';
import { Button, ListRow, Section } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { ActionRow, LinkRow } from '@/shared/LinkRows';
import { SettingsPage } from '@/shared/SettingsPage';
import { EmailSheet } from '../components/EmailSheet';
import { ExportRow } from '../components/ExportRow';
import { PasswordSheet } from '../components/PasswordSheet';
import { SignOutRow } from '../components/SignOutRow';
import { RejectedChanges } from '../components/RejectedChanges';
import { readRejected } from '../lib/rejected';
import { useSaveState } from '../lib/use-save-state';
import { useAccountNote } from '../lib/use-section-notes';

/** Pengaturan › Akun & data: akunnya, lalu datanya sudah tersimpan atau belum dan salinannya. */
export function Component() {
  const status = useAccountNote();
  const { t } = useTranslation();
  const { db, engine, session } = useData();
  const profile = useProfile();
  const [sheet, setSheet] = useState<'email' | 'password' | null>(null);
  const close = () => setSheet(null);
  const { state, when, pending, busy } = useSaveState();
  const rejected = useLiveRows(() => readRejected(db), [db]) ?? [];

  const note =
    state === 'saved'
      ? t('sync.notes.saved', { when })
      : state === 'waiting' && pending === 0
        ? t('sync.notes.waitingEmpty')
        : t(`sync.notes.${state}`, { count: pending });

  return (
    <SettingsPage section="account" status={status}>
      <Section id="settings-account" title={t('settings.account.title')}>
        <ul className="divide-y border-t">
          <LinkRow
            to="/profile"
            back={{ back: '/settings/account' }}
            title={t('profile.title')}
            note={profile?.display_name || t('profile.settingsNote')}
          />
          <ActionRow
            title={t('auth.fields.email')}
            note={session?.email}
            onClick={() => setSheet('email')}
          />
          <ActionRow title={t('auth.fields.password')} onClick={() => setSheet('password')} />
          <SignOutRow />
        </ul>
      </Section>
      {rejected.length > 0 ? <RejectedChanges items={rejected} /> : null}
      <Section id="data-state" title={t('sync.title')}>
        <ul className="divide-y border-t">
          <ListRow
            align="center"
            title={<span aria-live="polite">{t(`sync.state.${state}`)}</span>}
            note={note}
            trailing={
              state === 'waiting' ? null : (
                <Button variant="outline" disabled={busy} onClick={() => void engine.syncNow()}>
                  {t('sync.syncNow')}
                </Button>
              )
            }
          />
          <ExportRow />
        </ul>
      </Section>
      <EmailSheet open={sheet === 'email'} onClose={close} />
      <PasswordSheet open={sheet === 'password'} onClose={close} />
    </SettingsPage>
  );
}

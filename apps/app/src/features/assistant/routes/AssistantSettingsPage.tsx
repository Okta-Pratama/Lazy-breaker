import { messagesLeft, photosLeft } from '@lazy-breaker/core';
import { Button, ListRow, Skeleton, Switch } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Fold } from '@/shared/Fold';
import { SettingsPage } from '@/shared/SettingsPage';
import type { BackState } from '@/shared/use-back-to';
import { ConsentScreen, WhatIsSent } from '../components/ConsentScreen';
import { MoreQuota } from '../components/MoreQuota';
import {
  DISABLED,
  enabledSettings,
  useAssistantNote,
  useAssistantSettings,
  useSaveAssistant,
} from '../lib/settings';
import { useStatusQuery } from '../lib/use-assistant';

const BACK: BackState = { back: '/settings/assistant' };

/** Pengaturan › Asisten: menyala atau tidak, sisa jatahnya, dan apa yang dikirim. */
export function Component() {
  const { t } = useTranslation();
  const note = useAssistantNote();
  const settings = useAssistantSettings();
  const save = useSaveAssistant();
  const { data: status, isLoading } = useStatusQuery();
  const [open, setOpen] = useState(false);
  const plansOpen = status?.plans === true;
  const quota = status
    ? ([
        ['photos', photosLeft(status), status.photosPerDay],
        ['messages', messagesLeft(status), status.messagesPerDay],
      ] as const)
    : [];
  return (
    <SettingsPage section="assistant" status={note}>
      {!settings || (!settings.enabled && isLoading) ? (
        <Skeleton className="h-28 w-full" />
      ) : !settings.enabled ? (
        <ConsentScreen
          plans={plansOpen}
          body={t(plansOpen ? 'assistant.consent.bodyPlans' : 'assistant.consent.body')}
          action={t('assistant.consent.enable')}
          onEnable={() => void save(enabledSettings(plansOpen))}
        />
      ) : (
        <>
          <div>
            <ul className="divide-y border-y">
              <ListRow
                title={t('assistant.settings.enabled')}
                note={t('assistant.settings.enabledNote')}
                align="center"
                control={
                  <Switch
                    aria-label={t('assistant.settings.enabled')}
                    checked
                    onCheckedChange={() => void save(DISABLED)}
                  />
                }
              />
              {plansOpen || settings.plans ? (
                <ListRow
                  title={t('assistant.settings.plans')}
                  note={t('assistant.settings.plansNote')}
                  align="center"
                  control={
                    <Switch
                      aria-label={t('assistant.settings.plans')}
                      checked={settings.plans === true}
                      onCheckedChange={(plans) => void save({ ...settings, plans })}
                    />
                  }
                />
              ) : null}
              {quota.map(([key, left, total]) => (
                <ListRow
                  key={key}
                  title={t(`assistant.quota.${key}`)}
                  note={t('assistant.quota.title')}
                  align="center"
                  control={
                    <span className="text-muted-foreground tabular-nums">
                      <span className="font-semibold text-foreground">{left}</span>{' '}
                      {t('assistant.quota.of', { total })}
                    </span>
                  }
                />
              ))}
              <li>
                <Fold
                  open={open}
                  onToggle={() => setOpen((on) => !on)}
                  className="min-h-14 text-base font-medium text-foreground"
                >
                  {t('assistant.settings.sent')}
                </Fold>
                {open ? (
                  <div className="pt-2 pb-6">
                    <WhatIsSent plans={settings.plans === true} google={settings.google} />
                  </div>
                ) : null}
              </li>
            </ul>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/assistant" state={BACK}>
                {t('assistant.settings.open')}
              </Link>
            </Button>
          </div>
          <MoreQuota />
        </>
      )}
    </SettingsPage>
  );
}

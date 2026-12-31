import { Button, ListRow, Section, Skeleton, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { SettingsPage } from '@/shared/SettingsPage';
import type { BackState } from '@/shared/use-back-to';
import { ConsentScreen, WhatIsSent } from '../components/ConsentScreen';
import { QuotaRows } from '../components/QuotaPanel';
import { useAssistantNote, useAssistantSettings, useSaveAssistant } from '../lib/settings';
import { useAssistantStatus } from '../lib/use-assistant';

const BACK: BackState = { back: '/settings/assistant' };

/** Pengaturan › Asisten: menyala atau tidak, apa yang dikirim, dan sisa jatahnya. */
export function Component() {
  const { t } = useTranslation();
  const note = useAssistantNote();
  const settings = useAssistantSettings();
  const save = useSaveAssistant();
  const status = useAssistantStatus();
  return (
    <SettingsPage section="assistant" status={note}>
      {!settings ? (
        <Skeleton className="h-28 w-full" />
      ) : !settings.enabled ? (
        <ConsentScreen onEnable={() => void save({ enabled: true })} />
      ) : (
        <>
          <ul className="divide-y border-y">
            <ListRow
              title={t('assistant.settings.enabled')}
              note={t('assistant.settings.enabledNote')}
              control={
                <Switch
                  aria-label={t('assistant.settings.enabled')}
                  checked
                  onCheckedChange={(enabled) => void save({ enabled })}
                />
              }
            />
          </ul>
          {status ? (
            <Section id="assistant-quota" title={t('assistant.quota.title')}>
              <QuotaRows status={status} />
            </Section>
          ) : null}
          <WhatIsSent />
          <div>
            <Button asChild variant="outline">
              <Link to="/assistant" state={BACK}>
                {t('assistant.settings.open')}
              </Link>
            </Button>
          </div>
        </>
      )}
    </SettingsPage>
  );
}

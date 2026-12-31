import { Button, Skeleton } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { RobotPicture } from '@/shared/pictures/RobotPicture';
import { useBackTo } from '@/shared/use-back-to';
import { ConsentScreen } from '../components/ConsentScreen';
import { Conversation } from '../components/Conversation';
import { enabledSettings, useAssistantSettings, useSaveAssistant } from '../lib/settings';
import { useStatusQuery } from '../lib/use-assistant';

/** Asisten (blueprint 13): tulis atau foto, periksa rancangannya, lalu simpan. */
export function Component() {
  const { t } = useTranslation();
  const settings = useAssistantSettings();
  const save = useSaveAssistant();
  const backTo = useBackTo('/');
  const { data: status, isLoading } = useStatusQuery();
  const plansOpen = status?.plans === true;
  // Yang dikirim bertambah, jadi yang sudah menyalakan Asisten ditanya sekali lagi.
  const again = settings?.enabled === true && settings.plans === null;

  if (settings?.enabled && !(again && (plansOpen || isLoading))) return <Conversation />;
  let body: ReactNode = <Skeleton className="h-40 w-full" />;
  if (settings && !isLoading) {
    body = again ? (
      <ConsentScreen
        plans
        isNew
        body={t('assistant.again.body')}
        action={t('assistant.again.accept')}
        onEnable={() => void save({ enabled: true, plans: true, google: true })}
        decline={
          <Button
            variant="ghost"
            size="lg"
            onClick={() => void save({ enabled: true, plans: false, google: false })}
          >
            {t('assistant.again.decline')}
          </Button>
        }
      />
    ) : (
      <ConsentScreen
        plans={plansOpen}
        body={t(plansOpen ? 'assistant.consent.bodyPlans' : 'assistant.consent.body')}
        action={t('assistant.consent.enable')}
        onEnable={() => void save(enabledSettings(plansOpen))}
        decline={
          <Button asChild variant="ghost" size="lg">
            <Link to={backTo}>{t('assistant.consent.decline')}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t(
          isLoading || !settings
            ? 'assistant.title'
            : again
              ? 'assistant.again.title'
              : 'assistant.consent.title',
        )}
        documentTitle={t('assistant.title')}
        picture={<RobotPicture />}
      />
      <div className="mt-6">{body}</div>
    </div>
  );
}

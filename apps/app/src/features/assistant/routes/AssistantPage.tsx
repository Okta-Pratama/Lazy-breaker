import { Button, Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { RobotPicture } from '@/shared/pictures/RobotPicture';
import { useBackTo } from '@/shared/use-back-to';
import { ConsentScreen } from '../components/ConsentScreen';
import { Conversation } from '../components/Conversation';
import { useAssistantSettings, useSaveAssistant } from '../lib/settings';

/** Asisten (blueprint 13): tulis atau foto, periksa rancangannya, lalu simpan. */
export function Component() {
  const { t } = useTranslation();
  const settings = useAssistantSettings();
  const save = useSaveAssistant();
  const backTo = useBackTo('/');

  if (settings?.enabled) return <Conversation />;
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('assistant.consent.title')}
        documentTitle={t('assistant.title')}
        picture={<RobotPicture />}
      />
      <div className="mt-6">
        {settings ? (
          <ConsentScreen
            onEnable={() => void save({ enabled: true })}
            decline={
              <Button asChild variant="ghost" size="lg">
                <Link to={backTo}>{t('assistant.consent.decline')}</Link>
              </Button>
            }
          />
        ) : (
          <Skeleton className="h-40 w-full" />
        )}
      </div>
    </div>
  );
}

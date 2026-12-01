import { useTranslation } from 'react-i18next';
import { FullscreenPage } from '@/shared/Page';

export function Component() {
  const { t } = useTranslation();
  return <FullscreenPage title={t('workspace.editorTitle')} backTo="/workspace" phase={5} />;
}

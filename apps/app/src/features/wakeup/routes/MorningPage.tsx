import { useTranslation } from 'react-i18next';
import { SubPage } from '@/shared/Page';

// Layar pagi (ringkasan setelah bangun) juga relevan di web, jadi tidak dibatasi platform.
export function Component() {
  const { t } = useTranslation();
  return <SubPage title={t('wakeup.morningTitle')} phase={8} />;
}

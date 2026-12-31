import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { Page, UnsupportedOnPlatform } from '@/shared/Page';
import { PadlockPicture } from '@/shared/pictures/PadlockPicture';
import { Setup } from '../components/GuardSetup';

/** Onboarding Lazy Guard (04 §6): penjelasan → izin satu per satu → pilih aplikasi → kuota → uji. */
export function Component() {
  const { t } = useTranslation();
  const platform = usePlatform();
  if (!platform.guard.isSupported()) {
    return (
      <Page picture={<PadlockPicture />} title={t('guard.setup.title')} backTo="/guard">
        <UnsupportedOnPlatform feature={t('guard.title')} capability="appGuard" />
      </Page>
    );
  }
  return <Setup />;
}

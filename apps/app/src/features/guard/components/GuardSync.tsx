import { ChoiceDialog } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { useTimerStore } from '@/features/productivity';
import { useGuardSync } from '../lib/use-guard-sync';
import { useSoundSync } from '../lib/use-sound-sync';
import { useGuardUi } from '../lib/ui-store';

/** Dipasang sekali setelah masuk; hanya aktif di platform yang punya Guard (Android). */
export function GuardSync() {
  const platform = usePlatform();
  return (
    <>
      {platform.guard.isSupported() ? <GuardSyncActive /> : null}
      {platform.soundMode.isSupported() ? <SoundSyncActive /> : null}
    </>
  );
}

function SoundSyncActive() {
  useSoundSync();
  return null;
}

function GuardSyncActive() {
  useGuardSync();
  return <InterruptedDialog />;
}

/** "Lanjut fokus?" setelah fokus diakhiri karena aplikasi yang dibatasi dibuka (04 §2.7). */
export function InterruptedDialog() {
  const { t, i18n } = useTranslation();
  const interrupted = useGuardUi((s) => s.interrupted);
  const setInterrupted = useGuardUi((s) => s.setInterrupted);
  const requestStart = useTimerStore((s) => s.requestStart);
  if (!interrupted) return null;
  const time = new Date(interrupted.at).toLocaleTimeString(i18n.language, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  return (
    <ChoiceDialog
      open
      title={t('guard.interrupted.title')}
      description={t('guard.interrupted.description', {
        activity: interrupted.activityName,
        app: interrupted.appName,
        time,
      })}
      options={[
        {
          label: t('guard.interrupted.resume'),
          onSelect: () => {
            requestStart({
              cardId: null,
              activityTypeId: interrupted.activityTypeId,
              spaceId: null,
              immediate: true,
            });
            setInterrupted(null);
          },
        },
        {
          label: t('guard.interrupted.dismiss'),
          variant: 'outline',
          onSelect: () => setInterrupted(null),
        },
      ]}
    />
  );
}

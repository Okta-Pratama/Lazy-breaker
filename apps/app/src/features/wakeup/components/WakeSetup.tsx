import type { WakePermissions, WakePermissionType } from '@lazy-breaker/platform';
import { Button } from '@lazy-breaker/ui';
import { AlarmClock, Bell, Camera, MonitorUp, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Page } from '@/shared/Page';
import { PermissionStep } from '@/shared/SetupStep';
import { useUndoStore } from '@/shared/undo-store';
import { useSteps } from '@/shared/use-steps';
import { AlarmPicture } from '@/shared/pictures/AlarmPicture';
import { DIALOG_PERMISSIONS, missingPermissions } from '../lib/use-wake-permissions';

const HOME = '/guard';
const PATH = '/wakeup/setup';
const ICONS: Record<WakePermissionType, LucideIcon> = {
  exactAlarm: AlarmClock,
  fullScreenIntent: MonitorUp,
  notifications: Bell,
  camera: Camera,
};

interface Permission {
  permissions: WakePermissions;
  open: (type: WakePermissionType) => void;
}

/** Izin alarm yang belum ada, satu per satu. */
export function WakeSetup({ permissions, open }: Permission) {
  // Dikunci saat dibuka: langkah yang baru diizinkan tidak boleh hilang dari hitungannya.
  const [[first, ...rest]] = useState(() => missingPermissions(permissions, true));
  return first ? <Steps steps={[first, ...rest]} {...{ permissions, open }} /> : <Granted />;
}

function Granted() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Page picture={<AlarmPicture />} title={t('wakeup.setup.title')} backTo={HOME}>
      <div className="flex max-w-xl flex-col items-start gap-6">
        <p>{t('wakeup.setup.allDone')}</p>
        <Button size="lg" onClick={() => void navigate(HOME)}>
          {t('steps.done')}
        </Button>
      </div>
    </Page>
  );
}

function Steps({
  steps,
  permissions,
  open,
}: Permission & { steps: [WakePermissionType, ...WakePermissionType[]] }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const show = useUndoStore((s) => s.show);
  const { step, index, previous, next, go } = useSteps(steps);
  const [given, setGiven] = useState<WakePermissionType | null>(null);

  const forward = () => {
    setGiven(permissions[step] ? step : null);
    if (next) {
      go(next);
      return;
    }
    if (missingPermissions(permissions, true).length === 0) {
      show({ message: t('wakeup.setup.ready') });
    }
    void navigate(HOME);
  };

  return (
    <Page
      picture={<AlarmPicture />}
      title={t('wakeup.setup.title')}
      description={
        steps.length > 1
          ? t('steps.progress', { current: index + 1, total: steps.length })
          : undefined
      }
      backTo={previous ? `${PATH}?step=${previous}` : HOME}
    >
      <PermissionStep
        key={step}
        icon={ICONS[step]}
        title={t(`wakeup.setup.${step}.title`)}
        given={given && given !== step ? t(`wakeup.setup.${given}.title`) : null}
        granted={permissions[step]}
        reading={permissions}
        dialog={DIALOG_PERMISSIONS.has(step)}
        optional
        onOpen={() => open(step)}
        onNext={forward}
      >
        <p>{t(`wakeup.setup.${step}.why`)}</p>
      </PermissionStep>
    </Page>
  );
}

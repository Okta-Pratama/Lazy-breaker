import type { GuardSettings, RowOf } from '@lazy-breaker/core';
import type { GuardPermissions, GuardPermissionType } from '@lazy-breaker/platform';
import { Button, Skeleton } from '@lazy-breaker/ui';
import {
  Activity,
  BatteryCharging,
  Bell,
  Layers,
  LockKeyhole,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useGuardSettings } from '@/app/data/guard-settings';
import { usePlatform } from '@/app/use-platform';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { formatMinutes } from '@/shared/format-minutes';
import { Page } from '@/shared/Page';
import { PermissionStep, SetupStep } from '@/shared/SetupStep';
import { useUndoStore } from '@/shared/undo-store';
import { useBackTo } from '@/shared/use-back-to';
import { useSteps } from '@/shared/use-steps';
import { PadlockPicture } from '@/shared/pictures/PadlockPicture';
import { baseChoices, basePatch } from '../lib/leisure';
import { setupSteps } from '../lib/setup-steps';
import { useDeviceId, useGuardRows, useNativeGuard } from '../lib/use-guard-data';
import { notifyGuardChanged } from '../lib/use-guard-sync';
import { useSaveGuard } from '../lib/use-save-guard';
import { AppsStep } from './AppsStep';
import { OemGuide } from './OemGuide';

const PATH = '/guard/setup';
const PERMISSIONS = ['usageAccess', 'overlay', 'notifications', 'battery'] as const;
type PermissionStepName = (typeof PERMISSIONS)[number];
const ICONS = {
  usageAccess: Activity,
  overlay: Layers,
  notifications: Bell,
  battery: BatteryCharging,
};

const isPermission = (step: string): step is PermissionStepName =>
  PERMISSIONS.some((p) => p === step);
const isGranted = (permissions: GuardPermissions, step: PermissionStepName) =>
  permissions[step === 'battery' ? 'ignoringBatteryOptimizations' : step];

/** Memasang kunci aplikasi (04 §6): izin satu per satu, pilih aplikasi, jatahnya, lalu dicoba. */
export function Setup() {
  const { t } = useTranslation();
  const backTo = useBackTo('/guard');
  const settings = useGuardSettings();
  const rows = useGuardRows();
  const deviceId = useDeviceId();
  const { state } = useNativeGuard();
  const [params] = useSearchParams();
  // Izinnya ternyata kurang di akhir: langkahnya dihitung ulang dari keadaan sekarang.
  const [round, setRound] = useState(0);

  if (!settings || !rows || !deviceId || !state) {
    return (
      <Page picture={<PadlockPicture />} title={t('guard.setup.title')} backTo={backTo}>
        <Skeleton className="h-64 w-full max-w-xl" />
      </Page>
    );
  }
  return (
    <Steps
      key={round}
      wanted={round === 0 ? params.get('step') : null}
      onRestart={() => setRound((n) => n + 1)}
      settings={settings}
      apps={rows.apps.filter((a) => a.device_id === deviceId)}
      deviceId={deviceId}
      permissions={state.permissions}
      backTo={backTo}
    />
  );
}

function Steps({
  wanted,
  onRestart,
  settings,
  apps,
  deviceId,
  permissions,
  backTo,
}: {
  wanted: string | null;
  onRestart: () => void;
  settings: GuardSettings;
  apps: readonly RowOf<'guard_apps'>[];
  deviceId: string;
  permissions: GuardPermissions;
  backTo: string;
}) {
  const { t } = useTranslation();
  const platform = usePlatform();
  const { guard } = platform;
  const desktop = platform.kind === 'desktop';
  const navigate = useNavigate();
  const show = useUndoStore((s) => s.show);
  const save = useSaveGuard();
  // Dikunci saat dibuka: langkah yang baru diselesaikan tidak boleh hilang dari hitungannya.
  const [steps] = useState(() =>
    setupSteps({
      wanted,
      desktop,
      permissions,
      first: !apps.some((a) => a.is_limited),
    }),
  );
  const { step, index, previous, next, go } = useSteps(steps);
  const [given, setGiven] = useState<PermissionStepName | null>(null);
  const [failed, setFailed] = useState(false);

  const leave = (message: string) => {
    show({ message });
    void navigate(backTo, { replace: true });
  };
  const start = () => {
    notifyGuardChanged();
    return guard.start();
  };
  const finish = () =>
    void start().then(
      () => leave(t('guard.lock.turnedOn')),
      () => (step === 'test' ? setFailed(true) : onRestart()),
    );
  const forward = () => {
    setGiven(isPermission(step) && isGranted(permissions, step) ? step : null);
    if (next) go(next);
    else finish();
  };

  const missing = desktop
    ? []
    : (['usageAccess', 'overlay'] as const).filter((p) => !permissions[p]);
  const givenName =
    given && given !== step
      ? t(
          given === 'battery'
            ? 'settings.permissions.items.battery.title'
            : `guard.setup.${given}.title`,
        )
      : null;

  return (
    <Page
      picture={<PadlockPicture />}
      title={t('guard.setup.title')}
      description={
        steps.length > 1
          ? t('steps.progress', { current: index + 1, total: steps.length })
          : undefined
      }
      backTo={previous ? `${PATH}?step=${previous}` : backTo}
    >
      {step === 'intro' ? (
        <SetupStep
          icon={ShieldCheck}
          title={t('guard.setup.intro.title')}
          footer={
            <Button size="lg" onClick={forward}>
              {t('guard.setup.start')}
            </Button>
          }
        >
          <p>{t('guard.setup.intro.body')}</p>
          <p>{t(desktop ? 'guard.setup.intro.safeDesktop' : 'guard.setup.intro.safe')}</p>
          <p>{t('guard.setup.intro.privacy')}</p>
        </SetupStep>
      ) : isPermission(step) ? (
        <PermissionStep
          key={step}
          icon={ICONS[step]}
          title={t(`guard.setup.${step}.title`)}
          given={givenName}
          granted={isGranted(permissions, step)}
          reading={permissions}
          optional={step === 'notifications' || step === 'battery'}
          onOpen={() => void guard.openPermissionSettings(step satisfies GuardPermissionType)}
          onNext={forward}
          extra={
            step === 'battery' ? (
              <Button
                size="lg"
                variant="outline"
                onClick={() => void guard.openPermissionSettings('appDetails')}
              >
                {t('guard.setup.battery.appDetails')}
              </Button>
            ) : null
          }
        >
          <p>{t(`guard.setup.${step}.why`)}</p>
          {step === 'battery' ? <OemGuide /> : null}
        </PermissionStep>
      ) : step === 'apps' ? (
        <AppsStep
          given={givenName}
          deviceId={deviceId}
          saved={apps}
          alwaysAllowed={settings.alwaysAllowed}
          desktop={desktop}
          onSaved={(count) => {
            notifyGuardChanged();
            if (next) go(next);
            else leave(t('guard.apps.saved', { count }));
          }}
        />
      ) : step === 'quota' ? (
        <QuotaStep
          minutes={settings.baseDailyMinutes}
          onSave={(minutes) => {
            void save({ ...basePatch(settings, minutes), enabled: true }).then(forward);
          }}
        />
      ) : (
        <TestStep
          missing={missing.map((p) => t(`guard.setup.${p}.title`))}
          failed={failed}
          onTry={() => start().then(() => guard.testBlock())}
          onAllow={() => {
            const lacking = missing.find((p) => steps.includes(p));
            if (lacking) go(lacking);
            else onRestart();
          }}
          onFinish={finish}
        />
      )}
    </Page>
  );
}

function QuotaStep({ minutes, onSave }: { minutes: number; onSave: (minutes: number) => void }) {
  const { t } = useTranslation();
  const [picked, setPicked] = useState(minutes);
  return (
    <SetupStep
      icon={Timer}
      title={t('guard.setup.quota.title')}
      footer={
        <Button size="lg" onClick={() => onSave(picked)}>
          {t('steps.next')}
        </Button>
      }
    >
      <p>{t('guard.setup.quota.why')}</p>
      <ChoiceGroup
        name="guard-base"
        legend={t('guard.settings.base')}
        options={baseChoices(minutes).map((n) => ({
          value: String(n),
          label: formatMinutes(n, t),
        }))}
        value={String(picked)}
        onChange={(value) => setPicked(Number(value))}
      />
    </SetupStep>
  );
}

function TestStep({
  missing,
  failed,
  onTry,
  onAllow,
  onFinish,
}: {
  /** Nama izin wajib yang belum ada. */
  missing: readonly string[];
  /** Kuncinya gagal dinyalakan dari tombol Selesai. */
  failed: boolean;
  onTry: () => Promise<void>;
  onAllow: () => void;
  onFinish: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [trying, setTrying] = useState<'idle' | 'busy' | 'ready' | 'failed'>('idle');
  const tried = trying === 'ready';
  const run = () => {
    setTrying('busy');
    onTry().then(
      () => setTrying('ready'),
      () => setTrying('failed'),
    );
  };
  if (missing.length > 0) {
    return (
      <SetupStep
        icon={LockKeyhole}
        title={t('guard.setup.test.title')}
        footer={
          <Button size="lg" onClick={onAllow}>
            {t('guard.setup.test.allow')}
          </Button>
        }
      >
        <p role="alert" className="text-destructive">
          {t('guard.setup.test.missing', {
            names: new Intl.ListFormat(i18n.language).format(missing),
          })}
        </p>
      </SetupStep>
    );
  }
  return (
    <SetupStep
      icon={LockKeyhole}
      title={t('guard.setup.test.title')}
      footer={
        <>
          {tried ? (
            <Button size="lg" onClick={onFinish}>
              {t('guard.setup.finish')}
            </Button>
          ) : null}
          <Button
            size="lg"
            variant={tried ? 'outline' : 'default'}
            disabled={trying === 'busy'}
            onClick={run}
          >
            {t('guard.setup.test.run')}
          </Button>
          {tried ? null : (
            <Button size="lg" variant="outline" onClick={onFinish}>
              {t('guard.setup.finish')}
            </Button>
          )}
        </>
      }
    >
      <p>{t('guard.setup.test.why')}</p>
      {tried ? (
        <p role="status" className="font-medium">
          {t('guard.setup.test.ready')}
        </p>
      ) : trying === 'failed' || failed ? (
        <p role="alert" className="font-medium text-destructive">
          {t('guard.setup.test.failed')}
        </p>
      ) : null}
    </SetupStep>
  );
}

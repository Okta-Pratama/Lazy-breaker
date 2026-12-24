import type { GuardDeviceInfo, InstalledApp } from '@lazy-breaker/platform';
import { Button, Skeleton } from '@lazy-breaker/ui';
import {
  Activity,
  AppWindow,
  BatteryCharging,
  Bell,
  FilePlus,
  Layers,
  ShieldCheck,
  Timer,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { Page } from '@/shared/Page';
import { AppPicker, MinutesField, OemGuide, PermissionStep, StepFrame } from './SetupSteps';
import { saveSelection, selectableApps, suggested } from '../lib/apps';
import { updateGuardSettings, useGuardSettings } from '@/app/data/guard-settings';
import { useDeviceId, useGuardRows, useNativeGuard } from '../lib/use-guard-data';
import { GUARD_CHANGED } from '../lib/use-guard-sync';

const STEPS = [
  'intro',
  'usageAccess',
  'overlay',
  'notifications',
  'battery',
  'apps',
  'quota',
  'test',
] as const;
type Step = (typeof STEPS)[number];
/** Windows tidak punya izin per aplikasi maupun optimasi baterai: langsung pilih aplikasi. */
const DESKTOP_STEPS: readonly Step[] = ['intro', 'apps', 'quota', 'test'];

export function Setup() {
  const { t } = useTranslation();
  const platform = usePlatform();
  const { guard } = platform;
  const desktop = platform.kind === 'desktop';
  const steps: readonly Step[] = desktop ? DESKTOP_STEPS : STEPS;
  const navigate = useNavigate();
  const { db, session } = useData();
  const settingsRepo = useRepository('user_settings');
  const appsRepo = useRepository('guard_apps');
  const settings = useGuardSettings();
  const rows = useGuardRows();
  const deviceId = useDeviceId();
  const { state, refresh } = useNativeGuard();
  const [params] = useSearchParams();
  const [step, setStep] = useState<Step>(() => {
    const wanted = params.get('step');
    return steps.includes(wanted as Step) ? (wanted as Step) : 'intro';
  });
  const [device, setDevice] = useState<GuardDeviceInfo | null>(null);
  const [apps, setApps] = useState<InstalledApp[] | null>(null);
  const [selected, setSelected] = useState<Set<string> | null>(null); // null = pilihan awal
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    guard.getDeviceInfo().then(setDevice, () => undefined);
  }, [guard]);

  // Daftar aplikasi dimuat sekali saat masuk langkah pilih aplikasi (ikon base64 cukup berat).
  useEffect(() => {
    if (step !== 'apps' || apps !== null || !settings) return;
    Promise.all([guard.listInstalledApps(), guard.getProtectedApps()]).then(
      ([installed, protectedIds]) => {
        setApps(selectableApps(installed, protectedIds, settings.alwaysAllowed));
      },
      () => setApps([]),
    );
  }, [step, apps, guard, settings]);

  // Pilihan awal (sebelum pengguna mengubah apa pun): yang tersimpan untuk HP ini, atau saran.
  const initialSelection = useMemo(() => {
    if (!apps || !rows || !deviceId) return null;
    const saved = rows.apps.filter((a) => a.device_id === deviceId);
    return new Set(
      saved.length > 0
        ? saved.filter((a) => a.is_limited).map((a) => a.app_id)
        : apps.filter(suggested).map((a) => a.id),
    );
  }, [apps, rows, deviceId]);
  const selection = selected ?? initialSelection;

  const goto = (next: Step) => {
    setError(null);
    setStep(next);
    refresh();
  };
  const nextOf = (current: Step): Step =>
    steps[Math.min(steps.indexOf(current) + 1, steps.length - 1)] as Step;
  const advance = () => goto(nextOf(step));
  // Windows: game yang tidak ada di Start Menu dipilih langsung dari file .exe-nya.
  const pickExe = () => {
    setError(null);
    guard.pickApp().then(
      (app) => {
        if (!app || !selection) return;
        setApps((list) => (list?.some((a) => a.id === app.id) ? list : [app, ...(list ?? [])]));
        setSelected(new Set(selection).add(app.id));
      },
      () => setError(t('guard.setup.apps.pickFailed')),
    );
  };
  const open = (type: 'usageAccess' | 'overlay' | 'notifications' | 'battery' | 'appDetails') =>
    void guard.openPermissionSettings(type);

  const progress = t('guard.setup.progress', {
    current: steps.indexOf(step) + 1,
    total: steps.length,
  });
  const perms = state?.permissions;

  let body;
  if (!perms || !settings) {
    body = <Skeleton className="h-64 w-full" />;
  } else if (step === 'intro') {
    body = (
      <StepFrame
        icon={ShieldCheck}
        title={t('guard.setup.intro.title')}
        footer={<Button onClick={advance}>{t('guard.setup.start')}</Button>}
      >
        <p>{t('guard.setup.intro.body')}</p>
        <p className="text-muted-foreground">{t('guard.setup.intro.privacy')}</p>
        <p className="text-muted-foreground">
          {t(desktop ? 'guard.setup.intro.safeDesktop' : 'guard.setup.intro.safe')}
        </p>
      </StepFrame>
    );
  } else if (step === 'usageAccess' || step === 'overlay' || step === 'notifications') {
    const icons = { usageAccess: Activity, overlay: Layers, notifications: Bell };
    body = (
      <PermissionStep
        key={step}
        icon={icons[step]}
        type={step}
        granted={perms[step]}
        required={step !== 'notifications'}
        onOpen={() => open(step)}
        onNext={advance}
      />
    );
  } else if (step === 'battery') {
    body = (
      <StepFrame
        icon={BatteryCharging}
        title={t('guard.setup.battery.title')}
        footer={
          <>
            {perms.ignoringBatteryOptimizations ? (
              <Button onClick={advance}>{t('guard.setup.next')}</Button>
            ) : (
              <Button onClick={() => open('battery')}>{t('guard.setup.battery.open')}</Button>
            )}
            <Button variant="outline" onClick={() => open('appDetails')}>
              {t('guard.setup.battery.appDetails')}
            </Button>
            {!perms.ignoringBatteryOptimizations ? (
              <Button variant="ghost" onClick={advance}>
                {t('guard.setup.skip')}
              </Button>
            ) : null}
          </>
        }
      >
        <p>{t('guard.setup.battery.why')}</p>
        {device ? <OemGuide manufacturer={device.manufacturer} /> : null}
      </StepFrame>
    );
  } else if (step === 'apps') {
    body = (
      <StepFrame
        icon={AppWindow}
        title={t('guard.setup.apps.title')}
        footer={
          <Button
            disabled={!apps || !selection || selection.size === 0 || !appsRepo || !deviceId}
            onClick={() => {
              if (!apps || !selection || !appsRepo || !deviceId || !rows) return;
              void saveSelection(appsRepo, deviceId, apps, rows.apps, selection).then(advance);
            }}
          >
            {t('guard.setup.apps.save', { count: selection?.size ?? 0 })}
          </Button>
        }
      >
        <p>{t('guard.setup.apps.why')}</p>
        {apps && selection ? (
          <AppPicker
            apps={apps}
            selected={selection}
            onToggle={(id) =>
              setSelected(() => {
                const next = new Set(selection);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
              })
            }
          />
        ) : (
          <Skeleton className="h-64 w-full" aria-label={t('guard.setup.apps.loading')} />
        )}
        {desktop && apps && selection ? (
          <Button variant="outline" onClick={pickExe}>
            <FilePlus aria-hidden />
            {t('guard.setup.apps.pickExe')}
          </Button>
        ) : null}
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : null}
      </StepFrame>
    );
  } else if (step === 'quota') {
    body = (
      <StepFrame icon={Timer} title={t('guard.setup.quota.title')} footer={null}>
        <p>{t('guard.setup.quota.why')}</p>
        <MinutesField
          label={t('guard.settings.base')}
          hint={t('guard.setup.quota.hint')}
          initial={settings.baseDailyMinutes}
          min={settings.minDailyMinutes}
          max={settings.maxDailyMinutes}
          saveLabel={t('guard.setup.quota.save')}
          onSave={(value) => {
            if (!settingsRepo || !session) return;
            void updateGuardSettings(db, settingsRepo, session.userId, {
              baseDailyMinutes: value,
              enabled: true,
            }).then(advance);
          }}
        />
      </StepFrame>
    );
  } else {
    const canBlock = perms.usageAccess && perms.overlay;
    body = (
      <StepFrame
        icon={Zap}
        title={t('guard.setup.test.title')}
        footer={
          <>
            <Button
              disabled={!canBlock || testing}
              onClick={() => {
                setTesting(true);
                window.dispatchEvent(new Event(GUARD_CHANGED));
                guard
                  .start()
                  .then(() => guard.testBlock())
                  .catch(() => setError(t('guard.setup.test.failed')))
                  .finally(() => setTesting(false));
              }}
            >
              {t('guard.setup.test.run')}
            </Button>
            <Button
              variant="outline"
              disabled={!canBlock}
              onClick={() => {
                void guard
                  .start()
                  .then(() => navigate('/guard', { replace: true }))
                  .catch(() => setError(t('guard.setup.test.failed')));
              }}
            >
              {t('guard.setup.finish')}
            </Button>
          </>
        }
      >
        <p>{t(desktop ? 'guard.setup.test.whyDesktop' : 'guard.setup.test.why')}</p>
        {!canBlock ? <p className="text-destructive">{t('guard.setup.test.missing')}</p> : null}
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : null}
      </StepFrame>
    );
  }

  return (
    <Page title={t('guard.setup.title')} description={progress} backTo="/guard">
      <div className="max-w-xl">{body}</div>
    </Page>
  );
}

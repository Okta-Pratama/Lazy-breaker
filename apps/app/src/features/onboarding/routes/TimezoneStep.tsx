import { isValidTimeZone } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile } from '@/app/data/hooks';
import { useFormField } from '@/shared/use-form-field';
import { StepLayout } from '../components/StepLayout';
import { useOnboarding } from '../lib/use-onboarding';

type LocationState =
  | { kind: 'none' }
  | { kind: 'reading' }
  | { kind: 'set'; latitude: number; longitude: number }
  | { kind: 'failed' };

/** Langkah 3: zona waktu & lokasi (lokasi opsional, untuk waktu sholat). */
export function Component() {
  const { t } = useTranslation();
  const profile = useProfile();
  const onboarding = useOnboarding();
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timezone = useFormField(
    (v) => (isValidTimeZone(v.trim()) ? null : t('onboarding.timezone.invalid')),
    profile?.timezone ?? deviceZone,
  );
  const [location, setLocation] = useState<LocationState>(
    profile?.latitude != null && profile.longitude != null
      ? { kind: 'set', latitude: profile.latitude, longitude: profile.longitude }
      : { kind: 'none' },
  );
  const [busy, setBusy] = useState(false);

  function useCurrentLocation() {
    if (!('geolocation' in navigator)) {
      setLocation({ kind: 'failed' });
      return;
    }
    setLocation({ kind: 'reading' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          kind: 'set',
          // 5 desimal = numeric(8,5) di database (±1 m).
          latitude: Number(pos.coords.latitude.toFixed(5)),
          longitude: Number(pos.coords.longitude.toFixed(5)),
        });
      },
      () => setLocation({ kind: 'failed' }),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  async function next() {
    timezone.touch();
    if (!timezone.valid) return;
    setBusy(true);
    await onboarding.updateProfile({
      timezone: timezone.value.trim(),
      ...(location.kind === 'set'
        ? { latitude: location.latitude, longitude: location.longitude }
        : {}),
    });
    await onboarding.goTo('schedule');
  }

  return (
    <StepLayout
      step="timezone"
      title={t('onboarding.timezone.title')}
      description={t('onboarding.timezone.description')}
      onNext={() => void next()}
      busy={busy}
    >
      <TextField
        label={t('onboarding.timezone.field')}
        hint={t('onboarding.timezone.hint')}
        autoComplete="off"
        spellCheck={false}
        error={timezone.error}
        {...timezone.inputProps}
      />
      <div className="flex flex-col gap-2 rounded-lg border p-4">
        <p className="text-sm font-medium">{t('onboarding.location.title')}</p>
        <p className="text-sm text-muted-foreground">{t('onboarding.location.description')}</p>
        {location.kind === 'set' ? (
          <p className="text-sm tabular-nums">
            {t('onboarding.location.set', {
              lat: location.latitude.toFixed(2),
              lon: location.longitude.toFixed(2),
            })}
          </p>
        ) : null}
        {location.kind === 'failed' ? (
          <p className="text-sm text-muted-foreground">{t('onboarding.location.failed')}</p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          onClick={useCurrentLocation}
          disabled={location.kind === 'reading'}
        >
          <MapPin aria-hidden="true" strokeWidth={1.75} />
          {t('onboarding.location.use')}
        </Button>
      </div>
    </StepLayout>
  );
}

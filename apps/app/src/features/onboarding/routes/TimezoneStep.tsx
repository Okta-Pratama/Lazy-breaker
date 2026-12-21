import { isValidTimeZone } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { MapPin } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { useFormField } from '@/shared/use-form-field';
import { StepLayout } from '../components/StepLayout';
import { useOnboarding } from '../lib/use-onboarding';

/** Tiga zona Indonesia ditampilkan sebagai pilihan; zona lain diketik (mis. pengguna di luar negeri). */
const INDONESIA_ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] as const;
type ZoneChoice = (typeof INDONESIA_ZONES)[number] | 'other';

function zoneChoiceOf(zone: string): ZoneChoice {
  return (INDONESIA_ZONES as readonly string[]).includes(zone) ? (zone as ZoneChoice) : 'other';
}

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
  const initialZone = profile?.timezone ?? deviceZone;
  const [choice, setChoice] = useState<ZoneChoice>(zoneChoiceOf(initialZone));
  const timezone = useFormField(
    (v) => (isValidTimeZone(v.trim()) ? null : t('onboarding.timezone.invalid')),
    initialZone,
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
    let zone: string = choice;
    if (choice === 'other') {
      timezone.touch();
      if (!timezone.valid) return;
      zone = timezone.value.trim();
    }
    setBusy(true);
    await onboarding.updateProfile({
      timezone: zone,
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
      <ChoiceGroup
        name="timezone"
        legend={t('onboarding.timezone.field')}
        options={[
          ...INDONESIA_ZONES.map((value) => ({
            value,
            label: t(`onboarding.timezone.zones.${value.replace('Asia/', '').toLowerCase()}`),
          })),
          { value: 'other' as const, label: t('onboarding.timezone.other') },
        ]}
        value={choice}
        onChange={setChoice}
        variant="list"
      />
      {choice === 'other' ? (
        <TextField
          label={t('onboarding.timezone.otherField')}
          hint={t('onboarding.timezone.hint')}
          autoComplete="off"
          spellCheck={false}
          error={timezone.error}
          {...timezone.inputProps}
        />
      ) : null}
      <div className="flex flex-col gap-2 rounded-lg border bg-card p-5">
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

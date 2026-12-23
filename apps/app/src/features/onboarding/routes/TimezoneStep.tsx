import { isValidTimeZone } from '@lazy-breaker/core';
import { TextField } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { LocationPicker, type PickedLocation } from '@/shared/LocationPicker';
import { useFormField } from '@/shared/use-form-field';
import { StepLayout } from '../components/StepLayout';
import { useOnboarding } from '../lib/use-onboarding';

/** Tiga zona Indonesia ditampilkan sebagai pilihan; zona lain diketik (mis. pengguna di luar negeri). */
const INDONESIA_ZONES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] as const;
type ZoneChoice = (typeof INDONESIA_ZONES)[number] | 'other';

function zoneChoiceOf(zone: string): ZoneChoice {
  return (INDONESIA_ZONES as readonly string[]).includes(zone) ? (zone as ZoneChoice) : 'other';
}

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
  const [location, setLocation] = useState<PickedLocation | null>(
    profile?.latitude != null && profile.longitude != null
      ? { latitude: profile.latitude, longitude: profile.longitude, city: profile.city }
      : null,
  );
  const [busy, setBusy] = useState(false);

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
      ...location,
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
        <LocationPicker value={location} onPick={setLocation} />
      </div>
    </StepLayout>
  );
}

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { LocationPicker, type PickedLocation } from '@/shared/LocationPicker';
import { deviceTimeZone, INDONESIA_ZONES } from '@/shared/time-zones';
import { ZoneSelect } from '@/shared/ZoneSelect';
import { StepLayout } from '../components/StepLayout';
import { useOnboarding } from '../lib/use-onboarding';

const OTHER = 'other';

/** Langkah 3: zona waktu & lokasi (lokasi opsional, untuk waktu sholat). */
export function Component() {
  const { t } = useTranslation();
  const profile = useProfile();
  const onboarding = useOnboarding();
  const [zone, setZone] = useState<string>(
    profile?.timezone ?? deviceTimeZone() ?? INDONESIA_ZONES[0],
  );
  // Tiga zona Indonesia langsung terlihat; yang tinggal di luar negeri memilih dari daftar.
  const [other, setOther] = useState(!(INDONESIA_ZONES as readonly string[]).includes(zone));
  const [location, setLocation] = useState<PickedLocation | null>(
    profile?.latitude != null && profile.longitude != null
      ? { latitude: profile.latitude, longitude: profile.longitude, city: profile.city }
      : null,
  );
  const [busy, setBusy] = useState(false);

  async function next() {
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
          { value: OTHER, label: t('onboarding.timezone.other') },
        ]}
        value={other ? OTHER : zone}
        onChange={(value) => {
          setOther(value === OTHER);
          if (value !== OTHER) setZone(value);
        }}
        variant="list"
      />
      {other ? <ZoneSelect label={t('zones.pick')} value={zone} onChange={setZone} /> : null}
      <div className="flex flex-col gap-2 rounded-lg border bg-card p-5">
        <p className="text-sm font-medium">{t('onboarding.location.title')}</p>
        <p className="text-sm text-muted-foreground">{t('onboarding.location.description')}</p>
        <LocationPicker value={location} onPick={setLocation} />
      </div>
    </StepLayout>
  );
}

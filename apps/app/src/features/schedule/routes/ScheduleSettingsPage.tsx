import { PRAYER_ORDER, type PrayerName } from '@lazy-breaker/core';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  cn,
  Skeleton,
  TextField,
} from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useProfile, useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { LocationPicker, type PickedLocation } from '@/shared/LocationPicker';
import { Page, PAGE_CLASS } from '@/shared/Page';
import { ProductiveSettingsTabs } from '@/shared/ProductiveSettingsTabs';
import { useBackTo } from '@/shared/use-back-to';
import { Toggle } from '../components/Toggle';
import {
  useScheduleContext,
  useUpdatePrayerCheckins,
  useUpdateScheduleSettings,
} from '../lib/hooks';

function clampInt(value: string, min: number, max: number): number {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

/** Pengaturan › Produktif › Jadwal & sholat: sholat, check-in sholat, lokasi, dan tidur sehat (03 §4–5). */
export function Component() {
  const { t } = useTranslation();
  const backTo = useBackTo('/schedule');
  const ctx = useScheduleContext();
  const profile = useProfile();
  const profileRepo = useRepository('profiles');
  const update = useUpdateScheduleSettings();
  const updateCheckins = useUpdatePrayerCheckins();

  if (!ctx) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  const prayer = ctx.settings.prayer;
  const sleep = ctx.settings.sleep;

  function setPrayer(patch: Partial<typeof prayer>) {
    update((current) => ({ prayer: { ...current.prayer, ...patch } }));
  }

  function saveLocation(location: PickedLocation) {
    if (!profileRepo || !profile) return;
    profileRepo.update(profile.id, location).catch((error: unknown) => {
      console.warn('Lokasi gagal disimpan', error);
    });
  }

  return (
    <Page title={t('focus.settings.title')} backTo={backTo}>
      <ProductiveSettingsTabs value="schedule" />
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('schedule.settings.prayer.title')}</CardTitle>
            <CardDescription>{t('schedule.settings.prayer.description')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <LocationPicker
              value={ctx.location ? { ...ctx.location, city: ctx.city } : null}
              onPick={saveLocation}
            />
            {!ctx.location ? (
              <p className="text-sm text-muted-foreground">
                {t('schedule.settings.prayer.noLocation')}
              </p>
            ) : null}

            <Toggle
              checked={prayer.enabled}
              onChange={(enabled) => setPrayer({ enabled })}
              label={t('schedule.settings.prayer.enabled')}
            />

            <fieldset
              className={cn('flex flex-col gap-2', !prayer.enabled && 'opacity-60')}
              disabled={!prayer.enabled}
            >
              <legend className="mb-2 text-sm font-medium">
                {t('schedule.settings.prayer.adjustments')}
              </legend>
              {PRAYER_ORDER.map((name: PrayerName) => (
                <div
                  key={name}
                  className="flex items-center justify-between gap-4 border-b py-1 last:border-b-0"
                >
                  <Toggle
                    checked={prayer.enabledPrayers.includes(name)}
                    onChange={(on) =>
                      setPrayer({
                        enabledPrayers: on
                          ? PRAYER_ORDER.filter(
                              (p) => p === name || prayer.enabledPrayers.includes(p),
                            )
                          : prayer.enabledPrayers.filter((p) => p !== name),
                      })
                    }
                    label={t(`schedule.prayers.${name}`)}
                  />
                  <input
                    type="number"
                    min={-30}
                    max={30}
                    aria-label={t('schedule.settings.prayer.adjustmentFor', {
                      prayer: t(`schedule.prayers.${name}`),
                    })}
                    className="h-11 w-20 rounded-md border border-input bg-card px-3 text-right text-sm tabular-nums focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15"
                    value={prayer.adjustments[name]}
                    onChange={(e) =>
                      setPrayer({
                        adjustments: {
                          ...prayer.adjustments,
                          [name]: clampInt(e.target.value, -30, 30),
                        },
                      })
                    }
                  />
                </div>
              ))}
            </fieldset>

            <TextField
              // Penjelasannya selebar kartu, hanya isiannya yang pendek (T18).
              inputClassName="w-28"
              type="number"
              min={5}
              max={120}
              label={t('schedule.settings.prayer.duration')}
              hint={t('schedule.settings.prayer.durationHint')}
              value={prayer.durationMinutes}
              onChange={(e) => setPrayer({ durationMinutes: clampInt(e.target.value, 5, 120) })}
            />

            <ChoiceGroup
              name="prayer-guard"
              legend={t('schedule.settings.prayer.guardMode')}
              value={prayer.guardMode}
              onChange={(guardMode) => setPrayer({ guardMode })}
              options={(['none', 'focus', 'strict'] as const).map((m) => ({
                value: m,
                labelKey: `schedule.form.guardModes.${m}`,
              }))}
            />

            <Toggle
              checked={ctx.productivity.prayerCheckins}
              onChange={updateCheckins}
              label={t('schedule.settings.prayer.checkins')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('schedule.settings.sleep.title')}</CardTitle>
            <CardDescription>{t('schedule.settings.sleep.description')}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-6">
            <TextField
              className="w-44"
              type="number"
              min={4}
              max={12}
              step={0.5}
              label={t('schedule.settings.sleep.minHealthy')}
              value={sleep.minHealthyMinutes / 60}
              onChange={(e) =>
                update((c) => ({
                  sleep: {
                    ...c.sleep,
                    minHealthyMinutes: Math.round(clampFloat(e.target.value, 4, 12) * 60),
                  },
                }))
              }
            />
            <TextField
              className="w-44"
              type="number"
              min={4}
              max={12}
              step={0.5}
              label={t('schedule.settings.sleep.target')}
              value={sleep.targetMinutes / 60}
              onChange={(e) =>
                update((c) => ({
                  sleep: {
                    ...c.sleep,
                    targetMinutes: Math.round(clampFloat(e.target.value, 4, 12) * 60),
                  },
                }))
              }
            />
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}

function clampFloat(value: string, min: number, max: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
}

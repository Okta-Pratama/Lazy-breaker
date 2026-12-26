import { PRAYER_ORDER, prayerTimesForDay } from '@lazy-breaker/core';
import { cn, ListRow, ROW_LINK_CLASS, Section, Switch } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useProfile, useRepository } from '@/app/data/hooks';
import { LocationPicker, type PickedLocation } from '@/shared/LocationPicker';
import { RowArrow } from '@/shared/RowArrow';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';
import { describePrayerReminders } from '../lib/describe';
import {
  useNow,
  useUpdatePrayerCheckins,
  useUpdateScheduleSettings,
  type ScheduleContext,
} from '../lib/hooks';
import { currentLocalDay, formatClock } from '../lib/time';
import { PrayerTimesSheet } from './PrayerTimesSheet';

const LOCKS = ['none', 'focus', 'strict'] as const;

/**
 * Bagian Sholat di Pengaturan Produktif (03 §4). Isinya hilang bersama waktu sholatnya. Datanya
 * dibawa halamannya: kalau dimuat sendiri, bagian di bawahnya bergeser setelah halaman tampil.
 */
export function PrayerSettings({ ctx, back }: { ctx: ScheduleContext; back: BackState }) {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const profiles = useRepository('profiles');
  const update = useUpdateScheduleSettings();
  const updateCheckins = useUpdatePrayerCheckins();
  const now = useNow();
  const [editing, setEditing] = useState(false);

  const { location, city, timeZone, dayStart } = ctx;
  const { prayer } = ctx.settings;
  const set = (patch: Partial<typeof prayer>) =>
    update((current) => ({ prayer: { ...current.prayer, ...patch } }));
  const saveLocation = (picked: PickedLocation) => {
    if (!profiles || !profile) return;
    profiles.update(profile.id, picked).catch((error: unknown) => {
      console.warn('Lokasi gagal disimpan', error);
    });
  };
  const times = location
    ? prayerTimesForDay(currentLocalDay(now, timeZone, dayStart), location, prayer)
    : null;
  const shown = PRAYER_ORDER.filter((name) => prayer.enabledPrayers.includes(name));

  return (
    <Section id="prayer-settings" title={t('schedule.settings.prayer.title')}>
      <ul className="divide-y border-t">
        <ListRow
          title={t('schedule.settings.prayer.enabled')}
          note={t('schedule.settings.prayer.source')}
          control={
            <Switch
              checked={prayer.enabled}
              aria-label={t('schedule.settings.prayer.enabled')}
              onCheckedChange={(enabled) => set({ enabled })}
            />
          }
        />
        {prayer.enabled ? (
          <li className="py-4">
            <LocationPicker value={location ? { ...location, city } : null} onPick={saveLocation} />
            {location ? null : (
              <p className="mt-2 text-sm text-muted-foreground">
                {t('schedule.settings.prayer.noLocation')}
              </p>
            )}
          </li>
        ) : null}
        {prayer.enabled && times ? (
          <>
            <ListRow
              title={
                <button
                  type="button"
                  className={cn('text-left', ROW_LINK_CLASS)}
                  onClick={() => setEditing(true)}
                >
                  {t('schedule.settings.prayer.times')}
                </button>
              }
              note={
                shown.length > 0
                  ? shown
                      .map(
                        (name) =>
                          // Spasi tak putus: jamnya tidak pindah baris meninggalkan nama sholatnya.
                          `${t(`schedule.prayers.${name}`)}\u00a0${formatClock(times[name], timeZone, i18n.language)}`,
                      )
                      .join(', ')
                  : t('schedule.settings.prayer.allHidden')
              }
              control={<RowArrow />}
            />
            <ListRow
              title={
                <Link to="/settings/reminders" state={back} className={ROW_LINK_CLASS}>
                  {t('schedule.settings.prayer.reminders')}
                </Link>
              }
              note={describePrayerReminders(prayer.reminderOffsets, i18n.language, t)}
              control={<RowArrow />}
            />
            <ListRow
              title={t('schedule.settings.prayer.mark')}
              note={t('schedule.settings.prayer.markNote')}
              control={
                <Switch
                  checked={ctx.productivity.prayerCheckins}
                  aria-label={t('schedule.settings.prayer.mark')}
                  onCheckedChange={updateCheckins}
                />
              }
            />
            <li className="py-4">
              <SelectField
                label={t('schedule.settings.prayer.lock')}
                value={prayer.guardMode}
                onChange={(value) => {
                  const guardMode = LOCKS.find((mode) => mode === value);
                  if (guardMode) set({ guardMode });
                }}
              >
                {LOCKS.map((mode) => (
                  <option key={mode} value={mode}>
                    {t(`schedule.form.guardModes.${mode}`)}
                  </option>
                ))}
              </SelectField>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('schedule.settings.prayer.lockNote')}
              </p>
            </li>
          </>
        ) : null}
      </ul>
      <PrayerTimesSheet
        open={editing}
        times={times}
        timeZone={timeZone}
        prayer={prayer}
        onChange={set}
        onClose={() => setEditing(false)}
      />
    </Section>
  );
}

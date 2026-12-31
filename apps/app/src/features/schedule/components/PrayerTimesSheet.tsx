import {
  PRAYER_ORDER,
  type DayPrayerTimes,
  type PrayerName,
  type PrayerSettings,
} from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { withCurrent } from '@/shared/with-current';
import { MosquePicture } from '@/shared/pictures/MosquePicture';
import { formatClock } from '../lib/time';

/** Selisih dengan masjid biasanya beberapa menit; yang lebih jauh cukup beberapa pilihan. */
const SHIFTS = [
  -30, -20, -15, -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20,
  30,
];
const LENGTHS = [5, 10, 15, 20, 30, 45, 60];
const HIDDEN = 'hidden';

/** Jam tiap sholat hari ini: menyamakannya dengan masjid, atau tidak menampilkannya. */
export function PrayerTimesSheet({
  open,
  times,
  timeZone,
  prayer,
  onChange,
  onClose,
}: {
  open: boolean;
  times: DayPrayerTimes | null;
  timeZone: string;
  prayer: PrayerSettings;
  /** Langsung tersimpan, jadi jamnya ikut berubah saat digeser. */
  onChange: (patch: Partial<PrayerSettings>) => void;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation();
  const shift = (name: PrayerName, value: string) => {
    if (value === HIDDEN) {
      onChange({ enabledPrayers: prayer.enabledPrayers.filter((p) => p !== name) });
      return;
    }
    onChange({
      enabledPrayers: PRAYER_ORDER.filter((p) => p === name || prayer.enabledPrayers.includes(p)),
      adjustments: { ...prayer.adjustments, [name]: Number(value) },
    });
  };
  const shiftLabel = (minutes: number) =>
    minutes === 0
      ? t('schedule.settings.prayer.shiftNone')
      : t(`schedule.settings.prayer.${minutes < 0 ? 'shiftEarlier' : 'shiftLater'}`, {
          count: Math.abs(minutes),
        });

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent>
        <SheetHeader picture={<MosquePicture />} closeLabel={t('common.close')}>
          {t('schedule.settings.prayer.times')}
        </SheetHeader>
        <SheetDescription className="mt-0">
          {t('schedule.settings.prayer.timesHint')}
        </SheetDescription>
        <ul className="divide-y border-y">
          {PRAYER_ORDER.map((name) => {
            const on = prayer.enabledPrayers.includes(name);
            const title = t(`schedule.prayers.${name}`);
            return (
              <li
                key={name}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2"
              >
                <p>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted-foreground tabular-nums">
                    {on && times ? formatClock(times[name], timeZone, i18n.language) : '–'}
                  </span>
                </p>
                <SelectField
                  hideLabel
                  label={t('schedule.settings.prayer.shift', { prayer: title })}
                  value={on ? String(prayer.adjustments[name]) : HIDDEN}
                  onChange={(value) => shift(name, value)}
                >
                  <option value={HIDDEN}>{t('schedule.settings.prayer.hidden')}</option>
                  {withCurrent(SHIFTS, prayer.adjustments[name]).map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {shiftLabel(minutes)}
                    </option>
                  ))}
                </SelectField>
              </li>
            );
          })}
        </ul>
        <div>
          <SelectField
            label={t('schedule.settings.prayer.duration')}
            value={String(prayer.durationMinutes)}
            onChange={(value) => onChange({ durationMinutes: Number(value) })}
          >
            {withCurrent(LENGTHS, prayer.durationMinutes).map((minutes) => (
              <option key={minutes} value={minutes}>
                {formatMinutes(minutes, t)}
              </option>
            ))}
          </SelectField>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('schedule.settings.prayer.durationHint')}
          </p>
        </div>
        <SheetActions>
          <Button size="lg" onClick={onClose}>
            {t('schedule.settings.prayer.done')}
          </Button>
        </SheetActions>
      </SheetContent>
    </Sheet>
  );
}

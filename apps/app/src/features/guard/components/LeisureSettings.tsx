import type { GuardSettings } from '@lazy-breaker/core';
import { ListRow, Section, Switch } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GuardSettingsPatch } from '@/app/data/guard-settings';
import { Fold } from '@/shared/Fold';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
import { withCurrent } from '@/shared/with-current';
import { baseChoices, basePatch } from '../lib/leisure';

/** Kapan diberi tahu sebelum habis, dalam menit; yang lain dari versi lama tetap bisa dipilih. */
const WARNINGS: readonly (readonly number[])[] = [[], [1], [5], [5, 1], [10, 5]];

/** Waktu Santai (04 §2.1): jatah tiap hari, peringatannya, dan penyesuaiannya. */
export function LeisureSettings({
  settings,
  onSave,
}: {
  settings: GuardSettings;
  onSave: (patch: GuardSettingsPatch) => void;
}) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const { baseDailyMinutes: base, minDailyMinutes: min, maxDailyMinutes: max } = settings;
  const time = (minutes: number) => formatMinutes(minutes, t);
  const warn = [...settings.warnBeforeMinutes].sort((a, b) => b - a);
  const key = (list: readonly number[]) => list.join();
  const warnings = WARNINGS.some((w) => key(w) === key(warn)) ? WARNINGS : [...WARNINGS, warn];
  const minutesOf = (values: readonly number[]) =>
    values.map((n) => (
      <option key={n} value={n}>
        {time(n)}
      </option>
    ));

  return (
    <Section id="guard-set-leisure" title={t('guard.settings.leisure')}>
      <div className="mt-4 mb-4 flex flex-col gap-6">
        <SelectField
          label={t('guard.settings.base')}
          value={String(base)}
          onChange={(v) => onSave(basePatch(settings, Number(v)))}
        >
          {minutesOf(baseChoices(base))}
        </SelectField>
        <SelectField
          label={t('guard.settings.warn')}
          value={key(warn)}
          onChange={(v) =>
            onSave({ warnBeforeMinutes: v === '' ? [] : v.split(',').map((n) => Number(n)) })
          }
        >
          {warnings.map((list) => (
            <option key={key(list)} value={key(list)}>
              {list.length === 0
                ? t('guard.settings.warnNone')
                : t('guard.settings.warnTimes', {
                    times: new Intl.ListFormat(i18n.language).format(list.map(String)),
                  })}
            </option>
          ))}
        </SelectField>
      </div>
      <ul className="divide-y border-t">
        <ListRow
          title={t('guard.settings.adaptive')}
          note={t('guard.settings.adaptiveNote')}
          control={
            <Switch
              checked={settings.adaptiveWeekly}
              aria-label={t('guard.settings.adaptive')}
              onCheckedChange={(adaptiveWeekly) => onSave({ adaptiveWeekly })}
            />
          }
        />
        {settings.adaptiveWeekly ? (
          <li>
            <Fold
              open={open}
              controls="guard-set-range"
              onToggle={() => setOpen(!open)}
              className="py-3"
            >
              <span className="block text-base font-medium text-foreground">
                {t('guard.settings.range')}
              </span>
              {open ? null : (
                <span className="mt-1 block">
                  {t(min === 0 ? 'guard.settings.rangeMax' : 'guard.settings.rangeSummary', {
                    min: time(min),
                    max: time(max),
                  })}
                </span>
              )}
            </Fold>
            {open ? (
              <div id="guard-set-range" className="flex flex-col gap-6 pt-3 pb-6">
                <SelectField
                  label={t('guard.settings.min')}
                  value={String(min)}
                  onChange={(v) => onSave({ minDailyMinutes: Number(v) })}
                >
                  {minutesOf(
                    withCurrent(
                      [0, 15, 30, 45, 60].filter((n) => n <= base),
                      min,
                    ),
                  )}
                </SelectField>
                <SelectField
                  label={t('guard.settings.max')}
                  value={String(max)}
                  onChange={(v) => onSave({ maxDailyMinutes: Number(v) })}
                >
                  {minutesOf(
                    withCurrent(
                      [60, 90, 120, 180, 240].filter((n) => n >= base),
                      max,
                    ),
                  )}
                </SelectField>
              </div>
            ) : null}
          </li>
        ) : null}
        <ListRow
          title={t('guard.settings.rollover')}
          note={t('guard.settings.rolloverNote', { max: time(settings.rollover.maxMinutes) })}
          control={
            <Switch
              checked={settings.rollover.enabled}
              aria-label={t('guard.settings.rollover')}
              onCheckedChange={(enabled) => onSave({ rollover: { enabled } })}
            />
          }
        />
      </ul>
    </Section>
  );
}

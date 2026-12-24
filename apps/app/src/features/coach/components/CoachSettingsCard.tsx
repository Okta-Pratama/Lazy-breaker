import type { CoachSettings } from '@lazy-breaker/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Toggle } from './Toggle';

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;

export function CoachSettingsCard({
  settings,
  onChange,
}: {
  settings: CoachSettings;
  onChange: (patch: Partial<CoachSettings>) => void;
}) {
  const { t } = useTranslation();
  return (
    <Card id="coach-settings">
      <CardHeader>
        <CardTitle>{t('coach.settings.title')}</CardTitle>
        <CardDescription>{t('coach.settings.hint')}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col">
          <Toggle
            checked={settings.enabled}
            onChange={(enabled) => onChange({ enabled })}
            label={t('coach.settings.enabled')}
          />
          <Toggle
            checked={settings.shareAppNames}
            onChange={(shareAppNames) => onChange({ shareAppNames })}
            label={t('coach.settings.shareAppNames')}
          />
          <Toggle
            checked={settings.includeFinance}
            onChange={(includeFinance) => onChange({ includeFinance })}
            label={t('coach.settings.includeFinance')}
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t('coach.settings.day')}
            <select
              className="h-11 rounded-md border border-input bg-card px-3"
              value={settings.weeklyDay}
              onChange={(e) => onChange({ weeklyDay: Number(e.target.value) })}
            >
              {DAYS.map((day) => (
                <option key={day} value={day}>
                  {t(`coach.days.${String(day)}`)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t('coach.settings.time')}
            <input
              type="time"
              className="h-11 rounded-md border border-input bg-card px-3"
              value={settings.weeklyTime}
              onChange={(e) => {
                if (CLOCK.test(e.target.value)) onChange({ weeklyTime: e.target.value });
              }}
            />
          </label>
        </div>
      </CardContent>
    </Card>
  );
}

import {
  nextCoachReport,
  reportsLastWeek,
  type CoachSettings,
  type DayOptions,
} from '@lazy-breaker/core';
import { Button, ListRow, Section, Switch, TextField } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useNow } from '@/features/productivity';
import { formatDay, formatWallClock } from '@/features/schedule';
import { SelectField } from '@/shared/SelectField';
import type { BackState } from '@/shared/use-back-to';

const DAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const SHARED = ['shareAppNames', 'includeFinance'] as const;
const BACK: BackState = { back: '/settings/coach' };

/** Saran mingguan di Pengaturan: menyala atau tidak, apa yang ikut dikirim, dan kapan dibuat. */
export function WeeklySettings({
  settings,
  options,
  reported,
  onChange,
}: {
  settings: CoachSettings;
  options: DayOptions;
  /** `period_start` laporan yang sudah ada. */
  reported: readonly string[];
  onChange: (patch: Partial<CoachSettings>) => void;
}) {
  const { t, i18n } = useTranslation();
  const now = useNow();
  const locale = i18n.language;

  // Belum pernah menyala: isinya dijelaskan dulu di layar persetujuan (04 §7).
  if (!settings.enabled && reported.length === 0) {
    return (
      <Section id="coach-settings" title={t('coach.title')}>
        <p className="border-t pt-3 text-sm text-muted-foreground">{t('coach.settings.never')}</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/coach" state={BACK}>
            {t('coach.settings.look')}
          </Link>
        </Button>
      </Section>
    );
  }

  const day = settings.weeklyDay;
  return (
    <Section id="coach-settings" title={t('coach.title')}>
      <ul className="divide-y border-t">
        <ListRow
          title={t('coach.settings.enabled')}
          note={
            settings.enabled
              ? t('coach.settings.on', {
                  day: formatDay(nextCoachReport(settings, now, options, reported), locale, 'long'),
                  time: formatWallClock(settings.weeklyTime, locale),
                })
              : t('coach.settings.off')
          }
          control={
            <Switch
              aria-label={t('coach.settings.enabled')}
              checked={settings.enabled}
              onCheckedChange={(enabled) => onChange({ enabled })}
            />
          }
        />
        {settings.enabled
          ? SHARED.map((key) => (
              <ListRow
                key={key}
                title={t(`coach.settings.${key}`)}
                note={t(`coach.settings.${key}Note`)}
                control={
                  <Switch
                    aria-label={t(`coach.settings.${key}`)}
                    checked={settings[key]}
                    onCheckedChange={(on) => onChange({ [key]: on })}
                  />
                }
              />
            ))
          : null}
      </ul>
      {settings.enabled ? (
        <div className="mt-4 flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <SelectField
              label={t('coach.settings.day')}
              value={String(day)}
              onChange={(value) => onChange({ weeklyDay: Number(value) })}
            >
              {DAYS.map((n) => (
                <option key={n} value={n}>
                  {t(`coach.days.${String(n)}`)}
                </option>
              ))}
            </SelectField>
            <p className="text-sm text-muted-foreground">
              {reportsLastWeek(day)
                ? t('coach.settings.coversLast')
                : day === 7
                  ? t('coach.settings.coversWeek')
                  : t('coach.settings.coversPart', { day: t(`coach.days.${String(day)}`) })}
            </p>
          </div>
          <TextField
            label={t('coach.settings.time')}
            type="time"
            inputClassName="max-w-40"
            value={settings.weeklyTime}
            onChange={(e) => {
              if (/^\d{2}:\d{2}$/.test(e.target.value)) onChange({ weeklyTime: e.target.value });
            }}
          />
        </div>
      ) : null}
    </Section>
  );
}

import type { ProductivitySettings } from '@lazy-breaker/core';
import { Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatMinutesLong } from '@/shared/format-minutes';
import { SelectRow } from '@/shared/SettingRows';
import { useSaveProductivity } from '../lib/settings';
import { targetChoices } from '../lib/target-choices';

/** Target tiap hari di Pengaturan › Fokus; target per jenis diatur di halaman Perkembangan. */
export function TargetSettings({ settings }: { settings: ProductivitySettings }) {
  const { t } = useTranslation();
  const save = useSaveProductivity();
  const target = settings.dailyTargetMinutes;
  return (
    <Section id="target-settings" title={t('focus.settings.targetTitle')}>
      <ul className="divide-y border-t">
        <SelectRow
          label={t('focus.stats.dailyTarget')}
          note={
            <>
              {t('focus.stats.targetPerType')}{' '}
              <Link
                to="/focus/stats"
                className="font-medium text-foreground underline underline-offset-4"
              >
                {t('nav.stats')}
              </Link>
            </>
          }
          value={String(target)}
          onChange={(minutes) => save({ dailyTargetMinutes: Number(minutes) })}
        >
          {targetChoices('daily', target).map((minutes) => (
            <option key={minutes} value={minutes}>
              {formatMinutesLong(minutes, t)}
            </option>
          ))}
        </SelectRow>
      </ul>
    </Section>
  );
}

import { Skeleton } from '@lazy-breaker/ui';
import { useActivityTypes, useGoals } from '../lib/hooks';
import { useProductivitySettings } from '../lib/settings';
import { DailyTarget, Goals } from './ProductivitySettingsSections';

/** Target harian dan target per jenis, di Pengaturan › Perkembangan. */
export function TargetSettings() {
  const types = useActivityTypes();
  const settings = useProductivitySettings();
  const goals = useGoals();
  if (!types || !settings || !goals) return <Skeleton className="h-48 w-full" aria-busy="true" />;
  return (
    <div className="flex flex-col gap-8">
      <DailyTarget key={settings.dailyTargetMinutes} value={settings.dailyTargetMinutes} />
      <Goals goals={goals} types={types} />
    </div>
  );
}

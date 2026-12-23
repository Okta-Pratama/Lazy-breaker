import { Skeleton } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Page, PAGE_CLASS } from '@/shared/Page';
import {
  AddType,
  DailyTarget,
  IdleLimit,
  Goals,
  TypeRow,
  WorkspaceCountsAs,
} from '../components/ProductivitySettingsSections';
import { useActivityTypes, useGoals } from '../lib/hooks';
import { useProductivitySettings } from '../lib/settings';

/** Pengaturan › Produktif: target harian, jenis aktivitas, target per jenis (05 §4), waktu menyunting whiteboard (06 §8). */
export function Component() {
  const { t } = useTranslation();
  const types = useActivityTypes();
  const settings = useProductivitySettings();
  const goals = useGoals();

  if (!types || !settings || !goals) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="mt-4 h-64 w-full" />
      </div>
    );
  }

  return (
    <Page title={t('focus.settings.title')} backTo="/focus">
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        <div className="flex flex-col gap-8">
          <DailyTarget key={settings.dailyTargetMinutes} value={settings.dailyTargetMinutes} />
          <Goals goals={goals} types={types} />
          <IdleLimit key={settings.idleAutoPauseMinutes} value={settings.idleAutoPauseMinutes} />
          <WorkspaceCountsAs value={settings.workspaceCountsAs} types={types} />
        </div>
        <section aria-labelledby="types-title" className="flex flex-col gap-3">
          <h2 id="types-title" className="text-[17px] font-semibold tracking-tight">
            {t('focus.settings.typesTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('focus.settings.typesHint')}</p>
          <ul className="flex flex-col gap-2">
            {types.map((type) => (
              <TypeRow key={`${type.id}-${type.updated_at}`} type={type} />
            ))}
          </ul>
          <AddType types={types} />
        </section>
      </div>
    </Page>
  );
}

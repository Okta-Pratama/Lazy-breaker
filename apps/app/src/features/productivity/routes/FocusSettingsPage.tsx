import { Skeleton } from '@lazy-breaker/ui';
import { SettingsPage } from '@/shared/SettingsPage';
import { ActivityTypes } from '../components/ActivityTypes';
import { FocusSettings } from '../components/FocusSettings';
import { TargetSettings } from '../components/TargetSettings';
import { useAllTypes } from '../lib/hooks';
import { useProductivitySettings } from '../lib/settings';
import { useFocusNote } from '../lib/use-settings-note';

/** Pengaturan › Fokus: timer, target, dan jenis kegiatan (05 §4). */
export function Component() {
  const note = useFocusNote();
  const all = useAllTypes();
  const settings = useProductivitySettings();
  return (
    <SettingsPage section="focus" status={note}>
      {/* Ditunggu keduanya, supaya tidak ada bagian yang bergeser setelah halamannya tampil. */}
      {all && settings ? (
        <>
          <FocusSettings settings={settings} />
          <TargetSettings settings={settings} />
          <ActivityTypes
            settings={settings}
            types={all.filter((type) => type.deleted_at === null)}
            all={all}
          />
        </>
      ) : (
        <Skeleton className="h-64 w-full" />
      )}
    </SettingsPage>
  );
}

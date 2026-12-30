import { useTranslation } from 'react-i18next';
import { useProfile, useRepository } from '@/app/data/hooks';
import { useNow } from '@/features/schedule';
import { differentDeviceZone, zoneLabel } from '@/shared/time-zones';
import { useUndoableAction } from '@/shared/use-undoable';
import { ZoneSelect } from '@/shared/ZoneSelect';

/** Zona waktu (03 §8). Langsung tersimpan dan bisa diurungkan, seperti setelan lain. */
export function ZoneRow() {
  const { t } = useTranslation();
  const profile = useProfile();
  const repo = useRepository('profiles');
  const undoable = useUndoableAction();
  const now = useNow();
  if (!profile || !repo) return null;
  const device = differentDeviceZone(profile.timezone, now);
  return (
    <ZoneSelect
      label={t('zones.title')}
      note={device ? t('zones.differs', { device: zoneLabel(device) }) : t('zones.about')}
      value={profile.timezone}
      onChange={(timezone) =>
        void undoable(t('zones.saved', { zone: zoneLabel(timezone) }), ['profiles'], async () => {
          await repo.update(profile.id, { timezone });
        })
      }
    />
  );
}

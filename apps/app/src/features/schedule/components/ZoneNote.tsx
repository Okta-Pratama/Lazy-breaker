import { Button } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile, useRepository } from '@/app/data/hooks';
import { browserStorage } from '@/shared/browser-storage';
import { differentDeviceZone, zoneLabel } from '@/shared/time-zones';
import { useUndoableAction } from '@/shared/use-undoable';
import { Note } from './Note';

const KEPT = 'lb-zone-kept';

/**
 * Jam perangkat berbeda dari zona yang dipakai aplikasi, mis. sedang bepergian: alarm dan sholat
 * akan meleset kalau tidak ditanya. Yang memilih tetap tidak ditanya lagi sampai zonanya berubah.
 */
export function ZoneNote({ now }: { now: Date }) {
  const { t } = useTranslation();
  const profile = useProfile();
  const repo = useRepository('profiles');
  const undoable = useUndoableAction();
  const [kept, setKept] = useState(() => browserStorage()?.getItem(KEPT) ?? null);
  const device = profile ? differentDeviceZone(profile.timezone, now) : null;
  if (!profile || !repo || !device) return null;
  const choice = `${device}>${profile.timezone}`;
  if (kept === choice) return null;

  const names = { device: zoneLabel(device), zone: zoneLabel(profile.timezone) };
  return (
    <Note role="status" text={t('today.zone', names)}>
      <Button
        variant="outline"
        onClick={() => {
          void undoable(t('zones.saved', { zone: names.device }), ['profiles'], async () => {
            await repo.update(profile.id, { timezone: device });
          });
        }}
      >
        {t('today.zoneUse', names)}
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          browserStorage()?.setItem(KEPT, choice);
          setKept(choice);
        }}
      >
        {t('today.zoneKeep', names)}
      </Button>
    </Note>
  );
}

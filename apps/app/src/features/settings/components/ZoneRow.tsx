import { Button, Sheet, SheetContent, SheetDescription, SheetHeader } from '@lazy-breaker/ui';
import { Globe } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProfile, useRepository } from '@/app/data/hooks';
import { useNow } from '@/features/schedule';
import { ActionRow } from '@/shared/LinkRows';
import { SheetActions } from '@/shared/SheetActions';
import { differentDeviceZone, zoneCity, zoneLabel, zoneName } from '@/shared/time-zones';
import { useUndoableAction } from '@/shared/use-undoable';
import { ZoneSelect } from '@/shared/ZoneSelect';

/** Zona waktu: yang dipakai sekarang, dan lembar untuk menggantinya (03 §8). */
export function ZoneRow() {
  const { t, i18n } = useTranslation();
  const profile = useProfile();
  const now = useNow();
  const [open, setOpen] = useState(false);
  if (!profile) return null;
  const zone = profile.timezone;
  const device = differentDeviceZone(zone, now);
  return (
    <>
      <ActionRow
        icon={Globe}
        title={t('zones.title')}
        note={
          device
            ? t('zones.differs', { zone: zoneLabel(zone), device: zoneLabel(device) })
            : `${zoneName(zone, i18n.language, now)}, ${zoneCity(zone)}`
        }
        onClick={() => setOpen(true)}
      />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader closeLabel={t('common.close')}>{t('zones.title')}</SheetHeader>
          <SheetDescription className="mt-0">{t('zones.about')}</SheetDescription>
          {/* Isinya dilepas saat lembar tertutup, jadi selalu mulai dari yang tersimpan. */}
          <ZoneForm
            profileId={profile.id}
            saved={zone}
            device={device}
            onClose={() => setOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}

function ZoneForm({
  profileId,
  saved,
  device,
  onClose,
}: {
  profileId: string;
  saved: string;
  device: string | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const repo = useRepository('profiles');
  const undoable = useUndoableAction();
  // Yang membuka ini saat jamnya berbeda hampir pasti ingin mengikuti perangkatnya.
  const [zone, setZone] = useState(device ?? saved);
  const save = () => {
    onClose();
    if (!repo || zone === saved) return;
    void undoable(t('zones.saved', { zone: zoneLabel(zone) }), ['profiles'], async () => {
      await repo.update(profileId, { timezone: zone });
    });
  };
  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <ZoneSelect label={t('zones.pick')} value={zone} onChange={setZone} />
      <SheetActions>
        <Button type="button" size="lg" variant="outline" onClick={onClose}>
          {t('zones.cancel')}
        </Button>
        <Button type="submit" size="lg">
          {t('zones.save')}
        </Button>
      </SheetActions>
    </form>
  );
}

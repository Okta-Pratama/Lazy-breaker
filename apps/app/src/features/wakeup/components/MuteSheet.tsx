import { muteUntil, type AlarmMute, type MuteChoice } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { AlarmPicture } from '@/shared/pictures/AlarmPicture';

const UNTIL: readonly MuteChoice[] = ['hours', 'tomorrow', 'manual'];
const MODES = ['vibrate', 'silent'] as const;

/** "Jangan bunyikan alarm": sampai kapan, dan getar atau diam total. */
export function MuteSheet({
  open,
  afterEmergency,
  timeZone,
  onClose,
  onApply,
}: {
  open: boolean;
  afterEmergency: boolean;
  timeZone: string;
  onClose: () => void;
  onApply: (mute: AlarmMute) => void;
}) {
  const { t } = useTranslation();
  const [until, setUntil] = useState<MuteChoice>('tomorrow');
  const [mode, setMode] = useState<AlarmMute['mode']>('vibrate');
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent>
        <SheetHeader picture={<AlarmPicture />} closeLabel={t('common.close')}>
          {t('wakeup.mute.title')}
        </SheetHeader>
        <SheetDescription className="mt-0">
          {t(afterEmergency ? 'wakeup.mute.done' : 'wakeup.mute.description')}
        </SheetDescription>
        <ChoiceGroup
          name="mute-until"
          variant="list"
          legend={t('wakeup.mute.until')}
          value={until}
          onChange={setUntil}
          options={UNTIL.map((v) => ({ value: v, labelKey: `wakeup.mute.untilChoice.${v}` }))}
        />
        <ChoiceGroup
          name="mute-mode"
          legend={t('wakeup.mute.mode')}
          value={mode}
          onChange={setMode}
          className="[&>*]:flex-1 [&>*]:justify-center"
          options={MODES.map((v) => ({ value: v, labelKey: `wakeup.mute.modeChoice.${v}` }))}
        />
        <Button
          size="lg"
          onClick={() => onApply({ until: muteUntil(until, new Date(), timeZone), mode })}
        >
          {t('wakeup.mute.apply')}
        </Button>
      </SheetContent>
    </Sheet>
  );
}

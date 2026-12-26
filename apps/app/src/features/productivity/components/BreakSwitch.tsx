import { Button, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useReminderStatus } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import { useProductivitySettings } from '../lib/settings';
import { useTimerStore } from '../lib/timer-store';

/** Pengingat istirahat: satu pilihan untuk semua cara memulai timer di perangkat ini. */
export function BreakSwitch() {
  const { t } = useTranslation();
  const on = useTimerStore((s) => s.breaks);
  const setOn = useTimerStore((s) => s.setBreaks);
  const lengths = useProductivitySettings()?.pomodoro;
  const { status, request } = useReminderStatus();
  if (!lengths) return null;

  return (
    <div className="flex flex-col gap-2">
      <label className="flex cursor-pointer items-center justify-between gap-4 text-sm sm:justify-start sm:gap-6">
        <span>
          <span className="block font-medium">{t('focus.breaks.label')}</span>
          <span className="block text-muted-foreground">
            {t('focus.breaks.hint', {
              focus: formatMinutes(lengths.focus, t),
              rest: formatMinutes(lengths.shortBreak, t),
            })}
          </span>
        </span>
        <Switch checked={on} onCheckedChange={setOn} />
      </label>
      {on && status.state === 'prompt' ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <p className="min-w-0 flex-[1_1_14rem]">{t('focus.breaks.ask')}</p>
          <Button type="button" variant="outline" onClick={() => void request()}>
            {t('focus.breaks.allow')}
          </Button>
        </div>
      ) : null}
      {on && status.state === 'denied' ? (
        <p className="text-sm text-muted-foreground">{t('focus.breaks.denied')}</p>
      ) : null}
    </div>
  );
}

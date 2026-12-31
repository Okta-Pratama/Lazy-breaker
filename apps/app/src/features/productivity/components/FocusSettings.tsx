import type { ProductivitySettings } from '@lazy-breaker/core';
import { ListRow, Section, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatMinutesLong } from '@/shared/format-minutes';
import { SelectRow } from '@/shared/SettingRows';
import { withCurrent } from '@/shared/with-current';
import { useSaveProductivity } from '../lib/settings';

const IDLE = [3, 5, 10, 15, 30, 60];

type Turns = ProductivitySettings['pomodoro'];
const TURNS: Turns[] = [
  { focus: 15, shortBreak: 5, longBreak: 15, every: 4 },
  { focus: 25, shortBreak: 5, longBreak: 15, every: 4 },
  { focus: 45, shortBreak: 10, longBreak: 20, every: 3 },
  { focus: 50, shortBreak: 10, longBreak: 20, every: 3 },
  { focus: 90, shortBreak: 20, longBreak: 30, every: 2 },
];
const keyOf = (turns: Turns) =>
  [turns.focus, turns.shortBreak, turns.longBreak, turns.every].join('-');

/** Cara timer menghitung dan mengingatkan (05 §4), di Pengaturan › Fokus. */
export function FocusSettings({ settings }: { settings: ProductivitySettings }) {
  const { t } = useTranslation();
  const save = useSaveProductivity();
  const { idleAutoPauseMinutes: idle, pomodoro } = settings;
  const turns = TURNS.some((option) => keyOf(option) === keyOf(pomodoro))
    ? TURNS
    : [pomodoro, ...TURNS];

  return (
    <Section id="focus-settings" title={t('focus.settings.timerTitle')}>
      <ul className="divide-y border-t">
        <SelectRow
          label={t('focus.settings.turns')}
          note={t('focus.settings.turnsNote', {
            count: pomodoro.every,
            long: formatMinutesLong(pomodoro.longBreak, t),
          })}
          value={keyOf(pomodoro)}
          onChange={(value) => {
            const picked = turns.find((option) => keyOf(option) === value);
            if (picked) save({ pomodoro: picked });
          }}
        >
          {turns.map((option) => (
            <option key={keyOf(option)} value={keyOf(option)}>
              {t('focus.settings.turn', {
                focus: formatMinutesLong(option.focus, t),
                rest: formatMinutesLong(option.shortBreak, t),
              })}
            </option>
          ))}
        </SelectRow>
        <SelectRow
          label={t('focus.settings.idle')}
          note={t('focus.settings.idleNote')}
          value={String(idle)}
          onChange={(value) => save({ idleAutoPauseMinutes: Number(value) })}
        >
          {withCurrent(IDLE, idle)
            .filter((minutes) => minutes > 0)
            .map((minutes) => (
              <option key={minutes} value={minutes}>
                {t('focus.settings.idleAfter', { time: formatMinutesLong(minutes, t) })}
              </option>
            ))}
          <option value="0">{t('focus.settings.idleNever')}</option>
        </SelectRow>
        <ListRow
          title={t('focus.settings.lock')}
          note={t('focus.settings.lockNote')}
          control={
            <Switch
              checked={settings.focusLockDuringSession}
              aria-label={t('focus.settings.lock')}
              onCheckedChange={(on) => save({ focusLockDuringSession: on })}
            />
          }
        />
      </ul>
    </Section>
  );
}

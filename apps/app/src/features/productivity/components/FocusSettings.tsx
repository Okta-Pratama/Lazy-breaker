import type { ProductivitySettings, RowOf } from '@lazy-breaker/core';
import { ListRow, Section, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { formatMinutes } from '@/shared/format-minutes';
import { SelectField } from '@/shared/SelectField';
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

/** Bagian Fokus di Pengaturan Produktif (05 §4, 06 §8): cara timer menghitung dan mengingatkan. */
export function FocusSettings({
  settings,
  types,
}: {
  settings: ProductivitySettings;
  types: RowOf<'activity_types'>[];
}) {
  const { t } = useTranslation();
  const save = useSaveProductivity();
  const { idleAutoPauseMinutes: idle, pomodoro, workspaceCountsAs } = settings;
  const turns = TURNS.some((option) => keyOf(option) === keyOf(pomodoro))
    ? TURNS
    : [pomodoro, ...TURNS];
  // Jenis yang sudah dihapus tampil sebagai "Tidak dicatat": waktunya memang tidak dicatat lagi.
  const boardType = types.find((type) => type.slug === workspaceCountsAs)?.slug ?? '';

  return (
    <Section id="focus-settings" title={t('focus.settings.timerTitle')} className="scroll-mt-6">
      <ul className="divide-y border-t">
        <li className="py-4">
          <SelectField
            label={t('focus.settings.idle')}
            value={String(idle)}
            onChange={(value) => save({ idleAutoPauseMinutes: Number(value) })}
          >
            {withCurrent(IDLE, idle)
              .filter((minutes) => minutes > 0)
              .map((minutes) => (
                <option key={minutes} value={minutes}>
                  {formatMinutes(minutes, t)}
                </option>
              ))}
            <option value="0">{t('focus.settings.idleNever')}</option>
          </SelectField>
          <p className="mt-2 text-sm text-muted-foreground">{t('focus.settings.idleNote')}</p>
        </li>
        <li className="py-4">
          <SelectField
            label={t('focus.settings.turns')}
            value={keyOf(pomodoro)}
            onChange={(value) => {
              const picked = turns.find((option) => keyOf(option) === value);
              if (picked) save({ pomodoro: picked });
            }}
          >
            {turns.map((option) => (
              <option key={keyOf(option)} value={keyOf(option)}>
                {t('focus.settings.turn', {
                  focus: formatMinutes(option.focus, t),
                  rest: formatMinutes(option.shortBreak, t),
                })}
              </option>
            ))}
          </SelectField>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('focus.settings.turnsNote', {
              count: pomodoro.every,
              long: formatMinutes(pomodoro.longBreak, t),
            })}
          </p>
        </li>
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
        <li className="py-4">
          <SelectField
            label={t('focus.settings.board')}
            value={boardType}
            onChange={(value) => save({ workspaceCountsAs: value || null })}
          >
            <option value="">{t('focus.settings.boardOff')}</option>
            {types.map((type) => (
              <option key={type.id} value={type.slug}>
                {type.name}
              </option>
            ))}
          </SelectField>
          <p className="mt-2 text-sm text-muted-foreground">{t('focus.settings.boardNote')}</p>
        </li>
      </ul>
    </Section>
  );
}

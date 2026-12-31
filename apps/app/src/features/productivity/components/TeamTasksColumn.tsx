import type { DayOptions } from '@lazy-breaker/core';
import { useTranslation } from 'react-i18next';
import type { MyTask } from '../lib/use-my-tasks';
import { CardTile } from './CardTile';
import { COLUMN_CLASS, COLUMN_LIST_CLASS } from './column-class';

/**
 * Tugas tim yang ditugaskan kepadaku, sebagai satu kolom di papan pribadi (About #257). Tahapnya
 * milik papan timnya, jadi di sini kartunya tidak bisa digeser, hanya dibuka, dimulai, dan selesai.
 */
export function TeamTasksColumn({
  tasks,
  now,
  options,
  cardSeconds,
  runningCardId,
  failed,
  onOpen,
  onStart,
  onComplete,
}: {
  tasks: MyTask[];
  now: Date;
  options: DayOptions;
  cardSeconds: ReadonlyMap<string, number>;
  runningCardId: string | null;
  failed: boolean;
  onOpen: (card: MyTask['card']) => void;
  onStart: (card: MyTask['card']) => void;
  onComplete: (task: MyTask) => void;
}) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="team-tasks" className={COLUMN_CLASS}>
      <header className="flex items-baseline gap-2.5 px-2 pt-1 pb-1">
        <h2
          id="team-tasks"
          className="min-w-0 py-2.5 text-base leading-snug font-semibold break-words"
        >
          {t('focus.tasks.fromTeams')}
        </h2>
        <span className="text-sm text-muted-foreground tabular-nums">{tasks.length}</span>
      </header>
      <ul className={COLUMN_LIST_CLASS}>
        {tasks.map((task) => {
          const { card, team, doneColumn } = task;
          return (
            <li key={card.id}>
              <CardTile
                card={card}
                now={now}
                options={options}
                place={team}
                spentSeconds={cardSeconds.get(card.id) ?? 0}
                running={runningCardId === card.id}
                onOpen={() => onOpen(card)}
                // Pembaca di tim tidak punya kolom tujuan, dan tidak memakai timer ruang (11 §3.1).
                onToggle={doneColumn ? () => onComplete(task) : undefined}
                onStart={doneColumn ? () => onStart(card) : undefined}
              />
            </li>
          );
        })}
      </ul>
      {failed ? (
        <p role="alert" className="px-2 py-2 text-sm text-destructive">
          {t('focus.tasks.failed')}
        </p>
      ) : null}
    </section>
  );
}

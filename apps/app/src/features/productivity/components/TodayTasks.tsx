import { Button, cn, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TODAY_CARD } from '@/shared/today-card';
import { useCardSeconds } from '../lib/use-card-seconds';
import { useTaskList } from '../lib/use-task-list';
import { useRunningSession } from '../lib/use-timer';
import { CardHost } from './CardHost';
import { TaskList } from './TaskList';
import { TrackCard } from './TrackCard';

const SHORT_LIST = 5;

/**
 * Tugasku di Hari Ini (05 §2, 11 §4): yang terlambat, bertenggat sampai pekan ini, dan yang
 * ditugaskan ke saya.
 */
export function TodayTasks({ hideEmpty = false }: { hideEmpty?: boolean }) {
  const { t } = useTranslation();
  const { tasks, complete, failed } = useTaskList({ pick: 'today' });
  const cardSeconds = useCardSeconds();
  const runningCard = useRunningSession()?.card_id ?? null;
  if (!tasks || (hideEmpty && tasks.length === 0)) return null;
  return (
    <Section
      id="tasks-title"
      title={t('focus.tasks.title')}
      // Di PC kartunya tetap ada supaya susunan halaman tidak bergeser; di HP cukup hilang.
      className={cn(TODAY_CARD, tasks.length === 0 && 'max-lg:hidden')}
      action={
        <Button asChild variant="link" size="link">
          <Link to="/focus?view=boards">{t('focus.tasks.all')}</Link>
        </Button>
      }
    >
      {tasks.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">{t('focus.tasks.none')}</p>
      ) : (
        <TaskList
          tasks={tasks}
          limit={SHORT_LIST}
          onComplete={complete}
          failed={failed}
          // Yang tanpa tenggat tetap punya satu keterangan.
          placeOf={({ card, board, team }) => team ?? (card.due_at === null ? board.title : null)}
          // Tugas tim dicatat waktunya; tugas pribadi lewat detailnya, kecuali sedang berjalan.
          controlOf={({ card, team, editable }) =>
            editable && card.completed_at === null && (team !== null || card.id === runningCard) ? (
              <TrackCard
                card={card}
                spentSeconds={cardSeconds.get(card.id) ?? 0}
                running={card.id === runningCard}
              />
            ) : null
          }
        />
      )}
      <CardHost />
    </Section>
  );
}

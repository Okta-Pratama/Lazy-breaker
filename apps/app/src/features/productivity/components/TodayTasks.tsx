import { Button, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useTaskList } from '../lib/use-task-list';
import { CardHost } from './CardHost';
import { TaskList } from './TaskList';

const SHORT_LIST = 5;

/**
 * Tugasku di Hari Ini (05 §2, 11 §4): yang terlambat, bertenggat sampai pekan ini, dan yang
 * ditugaskan ke saya.
 */
export function TodayTasks() {
  const { t } = useTranslation();
  const { tasks, complete, failed } = useTaskList({ pick: 'today' });
  if (!tasks) return null;
  return (
    <Section
      id="tasks-title"
      title={t('focus.tasks.title')}
      // Di PC kolomnya tetap ada supaya susunan halaman tidak bergeser; di HP cukup hilang.
      className={tasks.length === 0 ? 'max-lg:hidden' : undefined}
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
          placeOf={({ card, board, team }) => (card.due_at === null ? (team ?? board.title) : null)}
        />
      )}
      <CardHost />
    </Section>
  );
}

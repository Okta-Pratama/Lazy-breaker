import { addDays, localTimeOf } from '@lazy-breaker/core';
import { Button, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatDueParts } from '../lib/format';
import { useDayOptions } from '../lib/hooks';
import { useDueCards } from '../lib/use-due-cards';
import { useNow } from '../lib/use-now';

/** Kartu terlambat, hari ini, dan pekan ini untuk layar Hari Ini (05 §2). */
export function DueCards() {
  const { t, i18n } = useTranslation();
  const due = useDueCards();
  const options = useDayOptions();
  const now = useNow();

  if (!due || !options) return null;
  const { timeZone } = options;
  const today = localTimeOf(now, timeZone).day;

  return (
    <Section
      id="due-cards-title"
      title={t('focus.dueToday.title')}
      // Di PC kolomnya tetap ada supaya susunan halaman tidak bergeser; di HP cukup hilang.
      className={due.length === 0 ? 'max-lg:hidden' : undefined}
      action={
        <Button asChild variant="link" size="link">
          <Link to="/focus?view=boards" aria-label={t('focus.views.boards')}>
            {t('focus.dueToday.boards')}
          </Link>
        </Button>
      }
    >
      {due.length === 0 ? (
        <p className="py-3 text-[15px] text-muted-foreground">{t('focus.dueToday.none')}</p>
      ) : (
        <ul className="divide-y">
          {due.map(({ card, board, status }) => {
            const { day, weekday, date, time } = formatDueParts(
              card.due_at ?? '',
              timeZone,
              i18n.language,
            );
            // Lebih dari sepekan lalu, nama harinya saja sudah tidak jelas.
            const recent = day > addDays(today, -7);
            const late = status === 'overdue';
            return (
              <ListRow
                key={card.id}
                lead={weekday}
                title={
                  <Link
                    to={`/focus/boards/${card.board_id}?card=${card.id}`}
                    aria-label={`${card.title}, ${t('focus.dueToday.openBoard', { board: board?.title ?? '' })}`}
                    className={ROW_LINK_CLASS}
                  >
                    {card.title}
                  </Link>
                }
                note={
                  late ? (
                    <span className="font-semibold text-destructive">
                      {t('focus.dueToday.late', { since: recent ? time : date })}
                    </span>
                  ) : status === 'today' ? (
                    t('focus.dueToday.today', { time })
                  ) : (
                    `${date}, ${time}`
                  )
                }
              />
            );
          })}
        </ul>
      )}
    </Section>
  );
}

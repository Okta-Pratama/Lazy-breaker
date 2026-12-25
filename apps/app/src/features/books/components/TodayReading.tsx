import { ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLibrary } from '../lib/hooks';

/** "Lanjutkan" di Hari Ini: bacaan terakhir yang belum selesai, dan buku sendiri yang terakhir ditulis. */
export function TodayReading({ writing }: { writing?: ReactNode }) {
  const { t } = useTranslation();
  const last = useLibrary()
    ?.items.filter((item) => item.lastReadAt && !item.finishedAt)
    .sort((a, b) => (b.lastReadAt ?? '').localeCompare(a.lastReadAt ?? ''))[0];
  if (!last && !writing) return null;
  return (
    <Section id="continue-title" title={t('today.continue')}>
      <ul>
        {writing}
        {last ? (
          <ListRow
            title={
              <Link to={`/books/${last.id}/read`} className={ROW_LINK_CLASS}>
                {last.title}
              </Link>
            }
            note={t('books.card.progress', { percent: Math.round(last.percent) })}
          />
        ) : null}
      </ul>
    </Section>
  );
}

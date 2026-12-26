import { addDays, describeActivity, toLocalDay, type LocalDay } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { ROW_LINK_CLASS } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { Fold } from '@/shared/Fold';
import { formatMinutes } from '@/shared/format-minutes';
import { useMemberNames } from '../lib/hooks';

const PAGE = 20;
const ROLE_PARAMS = ['role', 'fromRole', 'toRole'] as const;

/**
 * Riwayat ruang tim (ditulis trigger server, 11 §4) per hari, terbaru di atas. `limit` untuk
 * cuplikan di tab Tim; tanpa itu isinya bisa dibuka terus.
 */
export function SpaceActivityList({ spaceId, limit }: { spaceId: string; limit?: number }) {
  const { t, i18n } = useTranslation();
  const { db } = useData();
  const profile = useProfile();
  const nameOf = useMemberNames(spaceId);
  const [count, setCount] = useState(limit ?? PAGE);
  const rows = useLiveRows(
    async () =>
      (await db.rows('space_activity').where('space_id').equals(spaceId).toArray()).sort((a, b) =>
        b.created_at.localeCompare(a.created_at),
      ),
    [db, spaceId],
  );
  const timeZone = profile?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const today = toLocalDay(new Date(), timeZone);
  const dayFormat = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  const clock = new Intl.DateTimeFormat(i18n.language, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  });
  const dayLabel = (day: LocalDay) =>
    day === today
      ? t('focus.log.today')
      : day === addDays(today, -1)
        ? t('focus.log.yesterday')
        : dayFormat.format(new Date(`${day}T00:00:00Z`));

  if (!rows) return null;
  if (rows.length === 0) {
    return <p className="py-3 text-sm text-muted-foreground">{t('spaces.activity.empty')}</p>;
  }
  const days = new Map<LocalDay, typeof rows>();
  for (const row of rows.slice(0, count)) {
    const day = toLocalDay(new Date(row.created_at), timeZone);
    days.set(day, [...(days.get(day) ?? []), row]);
  }

  const textOf = (row: (typeof rows)[number]) => {
    const view = describeActivity(row, nameOf);
    const params: Record<string, string> = { ...view.params };
    // Peran disimpan sebagai kode (editor, viewer…); tampilkan sebutannya.
    for (const key of ROLE_PARAMS) {
      const value = params[key];
      if (value) params[key] = t(`spaces.roles.${value}`, { defaultValue: value });
    }
    if (view.durationSeconds !== undefined) {
      params.duration = formatMinutes(view.durationSeconds / 60, t);
    }
    return { ...view, text: t(view.key, params) };
  };

  return (
    <>
      {[...days].map(([day, entries]) => (
        <div key={day} className="not-first:mt-4">
          <h3 className="text-sm text-muted-foreground">{dayLabel(day)}</h3>
          <ol>
            {entries.map((row) => {
              const { text, boardId, cardId } = textOf(row);
              return (
                <li key={row.id} className="relative flex items-baseline gap-4 py-2 text-sm">
                  <time
                    dateTime={row.created_at}
                    className="w-12 shrink-0 text-muted-foreground tabular-nums"
                  >
                    {clock.format(new Date(row.created_at))}
                  </time>
                  <span className="min-w-0 wrap-break-word">
                    {boardId && cardId ? (
                      <Link
                        to={`/focus/boards/${boardId}?card=${cardId}`}
                        className={ROW_LINK_CLASS}
                      >
                        {text}
                      </Link>
                    ) : (
                      text
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
      {limit === undefined && rows.length > count ? (
        <Fold open={false} onToggle={() => setCount((n) => n + PAGE)}>
          {t('spaces.activity.more')}
        </Fold>
      ) : null}
    </>
  );
}

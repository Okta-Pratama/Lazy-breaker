import { describeActivity } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button } from '@lazy-breaker/ui';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useMemberNames } from '../lib/hooks';

const PAGE = 20;
const ROLE_PARAMS = ['role', 'fromRole', 'toRole'] as const;

/** Riwayat ruang tim (ditulis trigger server, 11 §4), terbaru di atas. */
export function SpaceActivityList({ spaceId }: { spaceId: string }) {
  const { t, i18n } = useTranslation();
  const { db } = useData();
  const nameOf = useMemberNames(spaceId);
  const [limit, setLimit] = useState(PAGE);
  const rows = useLiveRows(
    async () =>
      (await db.rows('space_activity').where('space_id').equals(spaceId).toArray()).sort((a, b) =>
        b.created_at.localeCompare(a.created_at),
      ),
    [db, spaceId],
  );
  const timeFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }),
    [i18n.language],
  );

  return (
    <section aria-labelledby="activity-title" className="rounded-lg border bg-card p-5">
      <h2 id="activity-title" className="text-[17px] font-semibold tracking-tight">
        {t('spaces.activity.title')}
      </h2>
      {rows && rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t('spaces.activity.empty')}</p>
      ) : (
        <ol className="mt-3 flex flex-col gap-2">
          {(rows ?? []).slice(0, limit).map((row) => {
            const view = describeActivity(row, nameOf);
            const params: Record<string, string> = { ...view.params };
            // Peran disimpan sebagai kode (editor, viewer…); tampilkan sebutannya.
            for (const key of ROLE_PARAMS) {
              const value = params[key];
              if (value) params[key] = t(`spaces.roles.${value}`, { defaultValue: value });
            }
            const text = t(view.key, params);
            return (
              <li key={row.id} className="text-sm">
                {view.boardId && view.cardId ? (
                  <Link
                    to={`/focus/boards/${view.boardId}?card=${view.cardId}`}
                    className="underline-offset-4 hover:underline"
                  >
                    {text}
                  </Link>
                ) : (
                  <span>{text}</span>
                )}
                <time dateTime={row.created_at} className="block text-xs text-muted-foreground">
                  {timeFormat.format(new Date(row.created_at))}
                </time>
              </li>
            );
          })}
        </ol>
      )}
      {rows && rows.length > limit ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2"
          onClick={() => setLimit((n) => n + PAGE)}
        >
          {t('spaces.activity.more')}
        </Button>
      ) : null}
    </section>
  );
}

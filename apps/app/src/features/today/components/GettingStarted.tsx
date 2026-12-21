import { useLiveRows } from '@lazy-breaker/db';
import { Button, cn } from '@lazy-breaker/ui';
import { CircleCheck, Circle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';

interface Progress {
  schedule: boolean;
  focus: boolean;
  finance: boolean;
  dismissed: boolean;
}

const STEPS = [
  { key: 'schedule', to: '/schedule/new' },
  { key: 'focus', to: '/focus' },
  { key: 'finance', to: '/finance' },
] as const;

/**
 * "Mulai di sini" untuk pengguna baru (About #154): tiga langkah pertama yang tercentang sendiri
 * dari data. Hilang setelah semuanya selesai, atau saat pengguna menutupnya.
 */
export function GettingStarted() {
  const { t } = useTranslation();
  const { db, session } = useData();
  const settings = useRepository('user_settings');
  const userId = session?.userId;

  const progress = useLiveRows<Progress | null>(async () => {
    if (!userId) return null;
    const row = await db.rows('user_settings').get(userId);
    const ui = (row?.ui ?? {}) as { gettingStartedDismissed?: unknown };
    const finance = (row?.finance ?? {}) as { enabled?: unknown };
    // Jadwal tidur dibuat otomatis di onboarding, jadi tidak dihitung sebagai "jadwal pertama".
    const event = await db
      .rows('events')
      .filter((e) => e.user_id === userId && e.deleted_at === null && e.kind !== 'sleep')
      .first();
    const session = await db
      .rows('activity_sessions')
      .filter((s) => s.user_id === userId && s.deleted_at === null)
      .first();
    return {
      schedule: event !== undefined,
      focus: session !== undefined,
      finance: finance.enabled === true,
      dismissed: ui.gettingStartedDismissed === true,
    };
  }, [db, userId]);

  if (!progress || progress.dismissed) return null;
  const doneCount = STEPS.filter((s) => progress[s.key]).length;
  if (doneCount === STEPS.length) return null;

  async function dismiss() {
    if (!settings || !userId) return;
    const row = await settings.get(userId);
    await settings.update(userId, { ui: { ...(row?.ui ?? {}), gettingStartedDismissed: true } });
  }

  return (
    <section
      aria-labelledby="getting-started-title"
      className="motif-dots rounded-lg border bg-card p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="getting-started-title" className="text-[17px] font-semibold tracking-tight">
            {t('today.gettingStarted.title')}
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t('today.gettingStarted.progress', { done: doneCount, total: STEPS.length })}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="-mr-2 -mt-2 shrink-0"
          aria-label={t('today.gettingStarted.dismiss')}
          onClick={() => void dismiss()}
        >
          <X aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      <ol className="mt-4 flex flex-col gap-1">
        {STEPS.map(({ key, to }) => {
          const done = progress[key];
          const Icon = done ? CircleCheck : Circle;
          return (
            <li key={key}>
              <Link
                to={to}
                className={cn(
                  'flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 hover:bg-secondary',
                  done && 'text-muted-foreground',
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn('size-5 shrink-0', done ? 'text-sky' : 'text-muted-foreground')}
                  strokeWidth={1.75}
                />
                <span className="flex flex-col">
                  <span className={cn('text-sm font-medium', done && 'line-through')}>
                    {t(`today.gettingStarted.steps.${key}.title`)}
                    {done ? (
                      <span className="sr-only"> {t('today.gettingStarted.doneLabel')}</span>
                    ) : null}
                  </span>
                  {done ? null : (
                    <span className="text-sm text-muted-foreground">
                      {t(`today.gettingStarted.steps.${key}.body`)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

import type { RowOf } from '@lazy-breaker/core';
import { cn, ListRow, ROW_LINK_CLASS, Switch } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import { useUndoableAction } from '@/shared/use-undoable';
import { notifyGuardChanged } from '../lib/use-guard-sync';

/** Satu aplikasi: dibatasi atau tidak, dan (dengan mengetuk namanya) batasnya sendiri. */
export function AppRow({ app, onEdit }: { app: RowOf<'guard_apps'>; onEdit: () => void }) {
  const { t } = useTranslation();
  const repo = useRepository('guard_apps');
  const undoable = useUndoableAction();
  const cap = app.daily_cap_minutes;
  const limit = !app.is_limited
    ? t('guard.apps.noteFree')
    : cap === null
      ? null
      : cap === 0
        ? t('guard.apps.noteLocked')
        : t('guard.apps.noteCap', { time: formatMinutes(cap, t) });
  const category = t(`guard.category.${app.category}`);
  const name = <span className="wrap-break-word">{app.display_name}</span>;

  return (
    <ListRow
      title={
        app.is_limited ? (
          <button type="button" onClick={onEdit} className={cn('text-left', ROW_LINK_CLASS)}>
            {name}
          </button>
        ) : (
          name
        )
      }
      note={limit ? t('guard.apps.note', { category, limit }) : category}
      control={
        <Switch
          className="z-10"
          checked={app.is_limited}
          aria-label={t('guard.apps.limit', { app: app.display_name })}
          onCheckedChange={(is_limited) => {
            if (!repo) return;
            void undoable(
              t(is_limited ? 'guard.apps.limited' : 'guard.apps.unlimited', {
                app: app.display_name,
              }),
              ['guard_apps'],
              () => repo.update(app.id, { is_limited }).then(notifyGuardChanged),
            );
          }}
        />
      }
    />
  );
}

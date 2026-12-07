import { isTemplateId, type TemplateId } from '@lazy-breaker/core';
import { Button, ConfirmDialog, EmptyState, Skeleton, TextField } from '@lazy-breaker/ui';
import { CloudOff, Pencil, Pin, PinOff, Plus, Shapes, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { personalSpaceId } from '@/app/data/spaces';
import { NewWhiteboardSheet } from '../components/NewWhiteboardSheet';
import { RenameSheet } from '../components/RenameSheet';
import {
  createWhiteboard,
  deleteWhiteboard,
  filterWhiteboards,
  sortWhiteboards,
  type WhiteboardSort,
} from '../lib/actions';
import { useDraftIds, useWhiteboards, type WhiteboardRow } from '../lib/hooks';
import { TEMPLATE_ICONS } from '../lib/template-icons';
import { usePendingDraftFlush } from '../lib/use-pending-flush';

export function Component() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { db, session, whiteboards: remote } = useData();
  const rows = useWhiteboards();
  const drafts = useDraftIds();
  const repo = useRepository('whiteboards');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<WhiteboardSort>('updated');
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<WhiteboardRow | null>(null);
  const [deleting, setDeleting] = useState<WhiteboardRow | null>(null);
  usePendingDraftFlush();

  const visible = useMemo(
    () => sortWhiteboards(filterWhiteboards(rows ?? [], query, i18n.language), sort, i18n.language),
    [rows, query, sort, i18n.language],
  );
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }),
    [i18n.language],
  );

  const create = async (input: { title: string; template: TemplateId }) => {
    if (!repo || !session) return;
    const spaceId = await personalSpaceId(db, session.userId);
    if (!spaceId) return;
    const row = await createWhiteboard(repo, { ...input, spaceId });
    setCreating(false);
    void navigate(`/workspace/${row.id}`);
  };

  if (!rows) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-6" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t('workspace.title')}</h1>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t('workspace.action')}
        </Button>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Shapes}
          title={t('workspace.emptyTitle')}
          description={t('workspace.emptyDescription')}
          action={{ label: t('workspace.action'), onClick: () => setCreating(true) }}
        />
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <TextField
              label={t('workspace.search')}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full sm:w-64"
            />
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t('workspace.sortLabel')}
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as WhiteboardSort)}
                className="h-11 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="updated">{t('workspace.sort.updated')}</option>
                <option value="title">{t('workspace.sort.title')}</option>
                <option value="created">{t('workspace.sort.created')}</option>
              </select>
            </label>
          </div>
          {visible.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">{t('workspace.noResults')}</p>
          ) : (
            <ul
              aria-label={t('workspace.listLabel')}
              className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visible.map((row) => {
                const Icon = isTemplateId(row.template) ? TEMPLATE_ICONS[row.template] : Shapes;
                return (
                  <li key={row.id} className="flex flex-col rounded-xl border bg-card shadow-sm">
                    <Link
                      to={`/workspace/${row.id}`}
                      className="flex flex-1 flex-col gap-2 rounded-t-xl p-4 outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex aspect-video items-center justify-center rounded-md bg-muted text-muted-foreground">
                        <Icon aria-hidden="true" strokeWidth={1.5} className="size-8" />
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold">
                        {row.is_pinned ? (
                          <Pin
                            aria-label={t('workspace.pinned')}
                            strokeWidth={1.75}
                            className="size-4 shrink-0 text-primary"
                          />
                        ) : null}
                        <span className="truncate">{row.title}</span>
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        {t('workspace.updated', {
                          when: dateFormat.format(new Date(row.updated_at)),
                        })}
                        {drafts?.has(row.id) ? (
                          <CloudOff
                            aria-label={t('workspace.unsynced')}
                            strokeWidth={1.75}
                            className="size-3.5"
                          />
                        ) : null}
                      </span>
                    </Link>
                    <div
                      className="flex justify-end gap-1 border-t px-2 py-1"
                      role="group"
                      aria-label={t('workspace.options', { title: row.title })}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={row.is_pinned ? t('workspace.unpin') : t('workspace.pin')}
                        onClick={() => void repo?.update(row.id, { is_pinned: !row.is_pinned })}
                      >
                        {row.is_pinned ? (
                          <PinOff aria-hidden="true" strokeWidth={1.75} />
                        ) : (
                          <Pin aria-hidden="true" strokeWidth={1.75} />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('workspace.rename')}
                        onClick={() => setRenaming(row)}
                      >
                        <Pencil aria-hidden="true" strokeWidth={1.75} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('workspace.delete')}
                        onClick={() => setDeleting(row)}
                      >
                        <Trash2 aria-hidden="true" strokeWidth={1.75} />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <NewWhiteboardSheet open={creating} onClose={() => setCreating(false)} onCreate={create} />
      <RenameSheet
        board={renaming}
        onClose={() => setRenaming(null)}
        onSave={async (board, title) => {
          await repo?.update(board.id, { title });
          setRenaming(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
        title={t('workspace.deleteTitle')}
        description={t('workspace.deleteDescription', { title: deleting?.title ?? '' })}
        confirmLabel={t('workspace.delete')}
        cancelLabel={t('workspace.cancel')}
        destructive
        onConfirm={() => {
          if (deleting && repo) void deleteWhiteboard(repo, db, remote, deleting);
          setDeleting(null);
        }}
      />
    </div>
  );
}

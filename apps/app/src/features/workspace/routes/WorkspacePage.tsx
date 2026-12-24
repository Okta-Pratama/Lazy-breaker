import { useUndoable } from '@/shared/use-undoable';
import { can, type TemplateId } from '@lazy-breaker/core';
import { Button, ConfirmDialog, EmptyState, Skeleton } from '@lazy-breaker/ui';
import { CloudOff, Pencil, Pin, PinOff, Plus, Shapes, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { SpaceSwitcher, useActiveSpace } from '@/features/spaces';
import { ListToolbar, SearchField, SortSelect } from '@/shared/ListControls';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { NewWhiteboardSheet } from '../components/NewWhiteboardSheet';
import { RenameSheet } from '../components/RenameSheet';
import { WhiteboardThumbnail } from '../components/WhiteboardThumbnail';
import {
  createWhiteboard,
  purgeWhiteboardFiles,
  filterWhiteboards,
  sortWhiteboards,
  type WhiteboardSort,
} from '../lib/actions';
import { importWhiteboard, WhiteboardImportError } from '../lib/export';
import { useDraftIds, useWhiteboardSaver, useWhiteboards, type WhiteboardRow } from '../lib/hooks';
import { usePendingDraftFlush } from '../lib/use-pending-flush';
import { useStringList } from '@/shared/use-string-list';

export function Component() {
  const { t, i18n } = useTranslation();
  const emptyHighlights = useStringList('workspace.emptyHighlights');
  const navigate = useNavigate();
  const { db, whiteboards: remote } = useData();
  const active = useActiveSpace();
  const spaceId = active?.space.id;
  const spaceRows = useWhiteboards(spaceId);
  // Hasil kueri ruang sebelumnya masih terpakai sesaat setelah berganti ruang: saring lagi.
  const rows = useMemo(
    () => (active ? spaceRows?.filter((w) => w.space_id === active.space.id) : undefined),
    [active, spaceRows],
  );
  const readOnly = !can(active?.role, 'edit_content', active?.kind);
  const drafts = useDraftIds();
  const repo = useRepository('whiteboards');
  const undoable = useUndoable();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<WhiteboardSort>('updated');
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState<WhiteboardRow | null>(null);
  const [deleting, setDeleting] = useState<WhiteboardRow | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const saver = useWhiteboardSaver();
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
    if (!repo || !spaceId || readOnly) return;
    const row = await createWhiteboard(repo, { ...input, spaceId });
    setCreating(false);
    void navigate(`/workspace/${row.id}`);
  };

  const importFile = async (file: File | undefined) => {
    if (!file || !repo || !spaceId || !saver || readOnly) return;
    setImportError(null);
    setImporting(true);
    try {
      const row = await importWhiteboard(repo, saver, {
        file,
        spaceId,
        untitled: t('workspace.untitled'),
      });
      void navigate(`/workspace/${row.id}`);
    } catch (error) {
      if (!(error instanceof WhiteboardImportError)) throw error;
      setImportError(t(`workspace.importFile.${error.reason}`));
    } finally {
      setImporting(false);
    }
  };

  if (!rows) {
    return (
      <div className={PAGE_CLASS} aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-4 h-32 w-full" />
      </div>
    );
  }

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('workspace.title')}
        description={t('workspace.subtitle')}
        actions={
          <>
            <SpaceSwitcher />
            {readOnly ? null : (
              <>
                {/* Cadangan .blb (mis. dari Google Drive) atau file excalidraw.com. */}
                <input
                  ref={fileInput}
                  type="file"
                  accept=".blb,.excalidraw,.json,application/json"
                  // Dipicu tombol Impor di sebelahnya; tombol itulah yang dipakai pembaca layar.
                  aria-hidden="true"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    void importFile(file);
                  }}
                />
                <Button
                  variant="outline"
                  disabled={importing}
                  aria-label={t('workspace.importFile.label')}
                  onClick={() => fileInput.current?.click()}
                >
                  <Upload aria-hidden="true" strokeWidth={1.75} />
                  <span aria-hidden="true" className="hidden sm:inline">
                    {importing
                      ? t('workspace.importFile.working')
                      : t('workspace.importFile.button')}
                  </span>
                </Button>
                {rows.length > 0 ? (
                  <Button onClick={() => setCreating(true)}>
                    <Plus aria-hidden="true" strokeWidth={1.75} />
                    {t('workspace.action')}
                  </Button>
                ) : null}
              </>
            )}
          </>
        }
      />
      {readOnly ? (
        <p role="note" className="mt-3 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      {importError ? (
        <p role="alert" className="mt-3 rounded-md bg-destructive/10 px-3 py-2 text-sm">
          {importError}
        </p>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState
          icon={Shapes}
          title={t('workspace.emptyTitle')}
          description={t('workspace.emptyDescription')}
          highlights={emptyHighlights}
          action={
            readOnly
              ? undefined
              : { label: t('workspace.action'), onClick: () => setCreating(true) }
          }
        />
      ) : (
        <>
          <ListToolbar className="mt-5 sm:max-w-md">
            <SearchField label={t('workspace.search')} value={query} onChange={setQuery} />
            <SortSelect<WhiteboardSort>
              label={t('workspace.sortLabel')}
              value={sort}
              onChange={setSort}
              options={(['updated', 'title', 'created'] as const).map((v) => ({
                value: v,
                label: t(`workspace.sort.${v}`),
              }))}
            />
          </ListToolbar>
          {visible.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">{t('workspace.noResults')}</p>
          ) : (
            <ul
              aria-label={t('workspace.listLabel')}
              className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visible.map((row) => {
                return (
                  <li
                    key={row.id}
                    className="flex min-w-0 flex-col rounded-xl border bg-card shadow-sm"
                  >
                    <Link
                      to={`/workspace/${row.id}`}
                      className="flex flex-1 flex-col gap-2 rounded-t-xl p-4 outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <WhiteboardThumbnail row={row} />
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
                    {readOnly ? null : (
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
                    )}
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
          if (deleting && repo) {
            // File di server baru dibuang setelah kesempatan mengurungkan lewat.
            void undoable(
              deleting.title,
              ['whiteboards'],
              () => repo.softDelete(deleting.id),
              () => void purgeWhiteboardFiles(db, remote, deleting),
            );
          }
          setDeleting(null);
        }}
      />
    </div>
  );
}

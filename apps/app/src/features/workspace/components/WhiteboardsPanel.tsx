import { can, type TemplateId } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Menu,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  Skeleton,
} from '@lazy-breaker/ui';
import { CloudOff, Ellipsis, Pencil, Pin, PinOff, Plus, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useActiveSpace } from '@/features/spaces';
import { Fold } from '@/shared/Fold';
import { SearchField } from '@/shared/ListControls';
import { useUndoable } from '@/shared/use-undoable';
import { NewWhiteboardSheet } from './NewWhiteboardSheet';
import { RenameSheet } from './RenameSheet';
import { WhiteboardThumbnail } from './WhiteboardThumbnail';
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

/** Pencarian baru berguna setelah papannya lebih dari satu layar. */
const SEARCH_FROM = 7;
/** Berbagi halaman dengan Bacaan, jadi yang terbaru dulu dan sisanya dibuka dengan satu ketukan. */
const SHORT_LIST = 3;
const SORTS: WhiteboardSort[] = ['updated', 'title', 'created'];

/** Bagian "Papan tulis" di tab Buku, Produktif: papan tulis di ruang aktif. */
export function WhiteboardsPanel() {
  const { t, i18n } = useTranslation();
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
  const [showAll, setShowAll] = useState(false);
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

  // Menyembunyikan satu papan saja tidak menghemat tempat: tombolnya sendiri sudah satu baris.
  const open = showAll || (rows?.length ?? 0) <= SHORT_LIST + 1;

  if (!rows) return <Skeleton className="h-32 w-full" aria-busy="true" />;

  return (
    <div>
      <div className="mb-2 flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-base font-semibold tracking-tight">{t('workspace.heading')}</h2>
        <div className="flex items-center gap-2">
          {readOnly && rows.length < 2 ? null : (
            <Menu>
              <MenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t('workspace.more')}>
                  <Ellipsis aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </Button>
              </MenuTrigger>
              <MenuContent>
                {rows.length > 1 ? (
                  <>
                    <MenuLabel>{t('workspace.sortLabel')}</MenuLabel>
                    <MenuRadioGroup
                      value={sort}
                      onValueChange={(v) => setSort(SORTS.find((x) => x === v) ?? 'updated')}
                    >
                      {SORTS.map((v) => (
                        <MenuRadioItem key={v} value={v}>
                          {t(`workspace.sort.${v}`)}
                        </MenuRadioItem>
                      ))}
                    </MenuRadioGroup>
                    {readOnly ? null : <MenuSeparator />}
                  </>
                ) : null}
                {readOnly ? null : (
                  <MenuItem disabled={importing} onSelect={() => fileInput.current?.click()}>
                    <Upload aria-hidden="true" strokeWidth={1.75} />
                    {t('workspace.importFile.label')}
                  </MenuItem>
                )}
              </MenuContent>
            </Menu>
          )}
          {readOnly ? null : (
            <Button
              variant="outline"
              aria-label={t('workspace.action')}
              onClick={() => setCreating(true)}
            >
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('workspace.create')}
            </Button>
          )}
        </div>
      </div>
      {readOnly ? null : (
        // Cadangan .blb (mis. dari Google Drive) atau file excalidraw.com. Dipicu dari menu; pilihan
        // menu itulah yang dipakai pembaca layar.
        <input
          ref={fileInput}
          type="file"
          accept=".blb,.excalidraw,.json,application/json"
          aria-hidden="true"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void importFile(file);
          }}
        />
      )}
      {importing ? (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          {t('workspace.importFile.working')}
        </p>
      ) : null}
      {readOnly ? (
        <p role="note" className="mb-4 rounded-md bg-secondary px-3 py-2 text-sm">
          {t('spaces.readOnly')}
        </p>
      ) : null}
      {importError ? (
        <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm">
          {importError}
        </p>
      ) : null}

      {rows.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">{t('workspace.emptyDescription')}</p>
      ) : (
        <>
          {open && rows.length >= SEARCH_FROM ? (
            <div className="mb-4 flex sm:max-w-sm">
              <SearchField label={t('workspace.search')} value={query} onChange={setQuery} />
            </div>
          ) : null}
          {visible.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">{t('workspace.noResults')}</p>
          ) : (
            <ul
              aria-label={t('workspace.listLabel')}
              className="divide-y overflow-hidden rounded-lg border bg-card sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent lg:grid-cols-3"
            >
              {visible.slice(0, open ? undefined : SHORT_LIST).map((row) => {
                return (
                  <li
                    key={row.id}
                    // Di HP sebaris seperti daftar lain; mulai 640px menjadi kartu bergambar besar.
                    className="relative flex min-w-0 items-center gap-3.5 px-4 py-3 transition-colors duration-150 sm:flex-col sm:items-stretch sm:gap-0 sm:rounded-lg sm:border sm:bg-card sm:p-3 sm:focus-within:border-ring sm:hover:border-input"
                  >
                    <WhiteboardThumbnail row={row} />
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:pt-2 sm:pl-1">
                      <div className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm font-medium">
                          {row.is_pinned ? (
                            <Pin
                              aria-label={t('workspace.pinned')}
                              strokeWidth={1.75}
                              className="size-4 shrink-0"
                            />
                          ) : null}
                          {/* Bidang tautannya seluruh kartu; tombol menu berada di atasnya. */}
                          <Link
                            to={`/workspace/${row.id}`}
                            className="line-clamp-2 min-w-0 rounded-sm wrap-break-word outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring"
                          >
                            {row.title}
                          </Link>
                        </span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="min-w-0">
                            {t('workspace.updated', {
                              when: dateFormat.format(new Date(row.updated_at)),
                            })}
                          </span>
                          {drafts?.has(row.id) ? (
                            <CloudOff
                              aria-label={t('workspace.unsynced')}
                              strokeWidth={1.75}
                              className="size-3.5 shrink-0"
                            />
                          ) : null}
                        </span>
                      </div>
                      {readOnly ? null : (
                        <Menu>
                          <MenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="relative z-1 shrink-0"
                              aria-label={t('workspace.options', { title: row.title })}
                            >
                              <Ellipsis aria-hidden="true" className="size-5" strokeWidth={1.75} />
                            </Button>
                          </MenuTrigger>
                          <MenuContent>
                            <MenuItem
                              onSelect={() =>
                                void repo?.update(row.id, { is_pinned: !row.is_pinned })
                              }
                            >
                              {row.is_pinned ? (
                                <PinOff aria-hidden="true" strokeWidth={1.75} />
                              ) : (
                                <Pin aria-hidden="true" strokeWidth={1.75} />
                              )}
                              {row.is_pinned ? t('workspace.unpin') : t('workspace.pin')}
                            </MenuItem>
                            <MenuItem onSelect={() => setRenaming(row)}>
                              <Pencil aria-hidden="true" strokeWidth={1.75} />
                              {t('workspace.rename')}
                            </MenuItem>
                            <MenuItem destructive onSelect={() => setDeleting(row)}>
                              <Trash2 aria-hidden="true" strokeWidth={1.75} />
                              {t('workspace.delete')}
                            </MenuItem>
                          </MenuContent>
                        </Menu>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {open ? null : (
            <Fold open={false} onToggle={() => setShowAll(true)}>
              {t('workspace.showMore', { count: rows.length - SHORT_LIST })}
            </Fold>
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

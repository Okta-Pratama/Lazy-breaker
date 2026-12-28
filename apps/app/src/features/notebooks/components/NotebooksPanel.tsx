import { can } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Skeleton,
} from '@lazy-breaker/ui';
import { Ellipsis, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { booksHome, type MySpace } from '@/features/spaces';
import { Fold } from '@/shared/Fold';
import type { BackState } from '@/shared/use-back-to';
import { useMediaQuery } from '@/shared/use-media-query';
import { useUndoable } from '@/shared/use-undoable';
import { createNotebook, type NotebookInput } from '../lib/actions';
import { useNotebooks, type NotebookRow } from '../lib/hooks';
import { useDeviceKey } from '../lib/use-device-key';
import { NotebookGrid } from './NotebookGrid';
import { NotebookSheet } from './NotebookSheet';

/** Dua baris; sisanya dibuka dengan satu ketukan, supaya papan tulis dan bacaan tidak jauh di bawah. */
const SHORT_LIST = { phone: 4, wide: 8 };

/** Buku buatan sendiri di tab Buku: milikku di Produktif, milik bersama di halaman tim. */
export function NotebooksPanel({ mine }: { mine: MySpace }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const spaceId = mine.space.id;
  const back = booksHome(mine.kind === 'team' ? spaceId : null);
  const rows = useNotebooks({ spaceId });
  // Hasil kueri ruang sebelumnya masih terpakai sesaat setelah berganti ruang: saring lagi.
  const items = useMemo(() => rows?.filter((i) => i.row.space_id === spaceId), [rows, spaceId]);
  const notebooks = useRepository('notebooks');
  const pages = useRepository('notebook_pages');
  const device = useDeviceKey();
  const undoable = useUndoable();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<NotebookRow | null>(null);
  const [deleting, setDeleting] = useState<NotebookRow | null>(null);
  const [showAll, setShowAll] = useState(false);
  const limit = useMediaQuery('(min-width: 640px)') ? SHORT_LIST.wide : SHORT_LIST.phone;

  if (!items) return <Skeleton className="h-40 w-full" aria-busy="true" />;
  const canWrite = can(mine.role, 'edit_content', mine.kind);
  const space = { id: mine.space.id, kind: mine.kind };
  const open = showAll || items.length <= limit;

  async function create(input: NotebookInput) {
    if (!notebooks || !pages || !device) return;
    const book = await createNotebook({ notebooks, pages }, space.id, input, device, t);
    const state: BackState = { back };
    void navigate(`/notebooks/${book.id}`, { state });
  }

  return (
    <section aria-labelledby="notebooks-title">
      <div className="mb-2 flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="notebooks-title" className="text-base font-semibold tracking-tight">
          {t(mine.kind === 'team' ? 'notebooks.team' : 'notebooks.mine')}
        </h2>
        {canWrite ? (
          <Button
            variant="outline"
            className="max-sm:px-3"
            disabled={!device}
            onClick={() => setCreating(true)}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('notebooks.new')}
          </Button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          {t(canWrite ? 'notebooks.empty' : 'notebooks.emptyReader')}
        </p>
      ) : (
        <NotebookGrid
          items={open ? items : items.slice(0, limit)}
          back={back}
          className="grid-cols-2 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4"
          menu={
            canWrite
              ? ({ row }) => (
                  <Menu>
                    <MenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={t('workspace.options', { title: row.title })}
                      >
                        <Ellipsis aria-hidden="true" strokeWidth={1.75} />
                      </Button>
                    </MenuTrigger>
                    <MenuContent>
                      <MenuItem onSelect={() => setEditing(row)}>
                        <Pencil aria-hidden="true" strokeWidth={1.75} />
                        {t('notebooks.edit')}
                      </MenuItem>
                      <MenuItem destructive onSelect={() => setDeleting(row)}>
                        <Trash2 aria-hidden="true" strokeWidth={1.75} />
                        {t('workspace.delete')}
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                )
              : undefined
          }
        />
      )}
      {open ? null : (
        <div className="mt-4">
          <Fold open={false} onToggle={() => setShowAll(true)}>
            {t('notebooks.showMore', { count: items.length - limit })}
          </Fold>
        </div>
      )}
      <NotebookSheet
        open={creating}
        space={space}
        onClose={() => setCreating(false)}
        onSave={create}
      />
      <NotebookSheet
        open={editing !== null}
        book={editing ?? undefined}
        space={space}
        onClose={() => setEditing(null)}
        onSave={async (input) => {
          if (editing) await notebooks?.update(editing.id, input);
          setEditing(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(next) => (next ? undefined : setDeleting(null))}
        title={t('notebooks.deleteTitle')}
        description={t('workspace.deleteDescription', { title: deleting?.title ?? '' })}
        confirmLabel={t('workspace.delete')}
        cancelLabel={t('workspace.cancel')}
        destructive
        onConfirm={() => {
          if (deleting && notebooks)
            void undoable(deleting.title, ['notebooks'], () => notebooks.softDelete(deleting.id));
          setDeleting(null);
        }}
      />
    </section>
  );
}

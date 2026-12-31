import { Button, ConfirmDialog, Menu, MenuContent, MenuItem, MenuTrigger } from '@lazy-breaker/ui';
import { Ellipsis, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import type { MySpace } from '@/features/spaces';
import { ShelfItem } from '@/shared/ShelfItem';
import { useUndoable } from '@/shared/use-undoable';
import type { NotebookItem } from '../lib/hooks';
import { NotebookCover } from './NotebookCover';
import { NotebookSheet } from './NotebookSheet';

/** Buku di rak, beserta menu ubah dan hapusnya. */
export function NotebookTile({
  item: { row, pageCount },
  mine,
  canWrite,
  back,
}: {
  item: NotebookItem;
  mine: MySpace;
  canWrite: boolean;
  back: string;
}) {
  const { t } = useTranslation();
  const notebooks = useRepository('notebooks');
  const undoable = useUndoable();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <ShelfItem
        to={`/notebooks/${row.id}`}
        state={{ back }}
        face={<NotebookCover cover={row.cover} title={row.title} />}
        note={
          <span className="min-w-0 truncate">{t('notebooks.pageCount', { count: pageCount })}</span>
        }
        menu={
          canWrite ? (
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
                <MenuItem onSelect={() => setEditing(true)}>
                  <Pencil aria-hidden="true" strokeWidth={1.75} />
                  {t('notebooks.edit')}
                </MenuItem>
                <MenuItem destructive onSelect={() => setDeleting(true)}>
                  <Trash2 aria-hidden="true" strokeWidth={1.75} />
                  {t('workspace.delete')}
                </MenuItem>
              </MenuContent>
            </Menu>
          ) : undefined
        }
      />
      <NotebookSheet
        open={editing}
        book={row}
        space={{ id: mine.space.id, kind: mine.kind }}
        onClose={() => setEditing(false)}
        onSave={async (input) => {
          await notebooks?.update(row.id, input);
          setEditing(false);
        }}
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t('notebooks.deleteTitle')}
        description={t('workspace.deleteDescription', { title: row.title })}
        confirmLabel={t('workspace.delete')}
        cancelLabel={t('workspace.cancel')}
        destructive
        onConfirm={() => {
          setDeleting(false);
          if (notebooks)
            void undoable(row.title, ['notebooks'], () => notebooks.softDelete(row.id));
        }}
      />
    </>
  );
}

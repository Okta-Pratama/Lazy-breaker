import { daysBetween, toLocalDay } from '@lazy-breaker/core';
import { Button, ConfirmDialog, Menu, MenuContent, MenuItem, MenuTrigger } from '@lazy-breaker/ui';
import { CloudOff, Ellipsis, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { ShelfItem } from '@/shared/ShelfItem';
import { useUndoable } from '@/shared/use-undoable';
import { purgeWhiteboardFiles } from '../lib/actions';
import { useDraftIds, type WhiteboardRow } from '../lib/hooks';
import { RenameSheet } from './RenameSheet';
import { WhiteboardThumbnail } from './WhiteboardThumbnail';

/** "hari ini", "kemarin", lalu tanggalnya setelah lewat seminggu. */
function describeEdited(iso: string, now: Date, locale: string): string {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const days = daysBetween(toLocalDay(now, timeZone), toLocalDay(iso, timeZone));
  return days > -7
    ? new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(Math.min(days, 0), 'day')
    : new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
}

/** Papan tulis di rak: melebar, menampilkan isinya sendiri, dengan nama di bilah bawah. */
export function WhiteboardTile({ row, canWrite }: { row: WhiteboardRow; canWrite: boolean }) {
  const { t, i18n } = useTranslation();
  const { db, whiteboards: remote } = useData();
  const repo = useRepository('whiteboards');
  const drafts = useDraftIds();
  const undoable = useUndoable();
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <>
      <ShelfItem
        to={`/workspace/${row.id}`}
        face={
          // Sedikit lebih pendek daripada buku, lalu tumbuh setinggi barisnya.
          <span className="flex aspect-[1.8/1] min-h-0 grow flex-col overflow-hidden rounded-md border border-input bg-card">
            <WhiteboardThumbnail row={row} />
            <span className="flex shrink-0 items-center gap-1.5 border-t px-3.5 py-2.5 text-[13px] leading-snug font-medium">
              {row.is_pinned ? (
                <Pin
                  aria-label={t('workspace.pinned')}
                  strokeWidth={1.75}
                  className="size-4 shrink-0"
                />
              ) : null}
              <span className="line-clamp-2 min-w-0 wrap-break-word">{row.title}</span>
            </span>
          </span>
        }
        note={
          <>
            <span className="min-w-0">
              {t('workspace.shelfNote', {
                when: describeEdited(row.updated_at, new Date(), i18n.language),
              })}
            </span>
            {drafts?.has(row.id) ? (
              <CloudOff
                aria-label={t('workspace.unsynced')}
                strokeWidth={1.75}
                className="size-3.5 shrink-0"
              />
            ) : null}
          </>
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
                <MenuItem onSelect={() => void repo?.update(row.id, { is_pinned: !row.is_pinned })}>
                  {row.is_pinned ? (
                    <PinOff aria-hidden="true" strokeWidth={1.75} />
                  ) : (
                    <Pin aria-hidden="true" strokeWidth={1.75} />
                  )}
                  {t(row.is_pinned ? 'workspace.unpin' : 'workspace.pin')}
                </MenuItem>
                <MenuItem onSelect={() => setRenaming(true)}>
                  <Pencil aria-hidden="true" strokeWidth={1.75} />
                  {t('workspace.rename')}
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
      <RenameSheet
        board={renaming ? row : null}
        onClose={() => setRenaming(false)}
        onSave={async (board, title) => {
          await repo?.update(board.id, { title });
          setRenaming(false);
        }}
      />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={t('workspace.deleteTitle')}
        description={t('workspace.deleteDescription', { title: row.title })}
        confirmLabel={t('workspace.delete')}
        cancelLabel={t('workspace.cancel')}
        destructive
        onConfirm={() => {
          setDeleting(false);
          if (!repo) return;
          // File di server baru dibuang setelah kesempatan mengurungkan lewat.
          void undoable(
            row.title,
            ['whiteboards'],
            () => repo.softDelete(row.id),
            () => void purgeWhiteboardFiles(db, remote, row),
          );
        }}
      />
    </>
  );
}

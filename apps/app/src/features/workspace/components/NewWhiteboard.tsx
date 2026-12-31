import type { TemplateId } from '@lazy-breaker/core';
import { useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { createWhiteboard } from '../lib/actions';
import { importWhiteboard, WhiteboardImportError } from '../lib/export';
import { useWhiteboardSaver } from '../lib/hooks';
import { usePendingDraftFlush } from '../lib/use-pending-flush';
import { NewWhiteboardSheet } from './NewWhiteboardSheet';

/** Papan tulis baru, dari template atau dari berkas; sesudahnya papannya langsung terbuka. */
export function NewWhiteboard({
  spaceId,
  open,
  onClose,
  fileInput,
}: {
  spaceId: string;
  open: boolean;
  onClose: () => void;
  /** Dipicu dari menu Tambah; pilihan menu itulah yang dipakai pembaca layar. */
  fileInput: RefObject<HTMLInputElement | null>;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const repo = useRepository('whiteboards');
  const saver = useWhiteboardSaver();
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  usePendingDraftFlush();

  const create = async (input: { title: string; template: TemplateId }) => {
    if (!repo) return;
    const row = await createWhiteboard(repo, { ...input, spaceId });
    onClose();
    void navigate(`/workspace/${row.id}`);
  };

  const importFile = async (file: File | undefined) => {
    if (!file || !repo || !saver || importing) return;
    setError(null);
    setImporting(true);
    try {
      const row = await importWhiteboard(repo, saver, {
        file,
        spaceId,
        untitled: t('workspace.untitled'),
      });
      void navigate(`/workspace/${row.id}`);
    } catch (reason) {
      if (!(reason instanceof WhiteboardImportError)) throw reason;
      setError(t(`workspace.importFile.${reason.reason}`));
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      {/* Cadangan .blb (mis. dari Google Drive) atau file excalidraw.com. */}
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
      {importing ? (
        <p role="status" className="mb-3 text-sm text-muted-foreground">
          {t('workspace.importFile.working')}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="mb-4 rounded-md bg-destructive/10 px-3 py-2 text-sm">
          {error}
        </p>
      ) : null}
      <NewWhiteboardSheet open={open} onClose={onClose} onCreate={create} />
    </>
  );
}

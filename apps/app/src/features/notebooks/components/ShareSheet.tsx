import { can } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { Copy, Printer, Users } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useMySpaces, type MySpace } from '@/features/spaces';
import { copyNotebook } from '../lib/actions';
import type { NotebookRow } from '../lib/hooks';

/** Bagikan: siapa yang bisa membuka, salin ke tim, atau cetak dan simpan sebagai PDF. */
export function ShareSheet({
  open,
  book,
  space,
  onClose,
  onPrint,
  beforeCopy,
}: {
  open: boolean;
  book: NotebookRow;
  space: MySpace;
  onClose: () => void;
  onPrint: () => void;
  /** Tulisan terakhir harus tersimpan dulu supaya ikut tersalin. */
  beforeCopy: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { db, notebookFiles } = useData();
  const notebooks = useRepository('notebooks');
  const pages = useRepository('notebook_pages');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const teams = useMySpaces()?.filter(
    (s) => s.kind === 'team' && s.space.id !== book.space_id && can(s.role, 'edit_content', s.kind),
  );

  async function copyTo(spaceId: string) {
    if (!notebooks || !pages) return;
    setBusy(true);
    setFailed(false);
    try {
      await beforeCopy();
      const copy = await copyNotebook(
        { db, files: notebookFiles, notebooks, pages },
        book,
        spaceId,
      );
      onClose();
      void navigate(`/notebooks/${copy.id}`);
    } catch (error) {
      console.error('Buku gagal disalin', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent>
        <SheetTitle>{t('notebooks.share')}</SheetTitle>
        <SheetDescription>
          {space.kind === 'team'
            ? t('notebooks.sharedWith', { name: space.space.name })
            : t('notebooks.private')}
        </SheetDescription>
        {teams && teams.length > 0 ? (
          <section aria-labelledby="copy-title">
            <h3 id="copy-title" className="text-sm font-medium">
              {t('notebooks.copyTo')}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{t('notebooks.copyHint')}</p>
            <ul className="mt-3 divide-y rounded-lg border">
              {teams.map(({ space: team }) => (
                <li key={team.id} className="flex items-center gap-3 py-1 pr-1 pl-4">
                  <Users aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0 flex-1 text-sm wrap-break-word">{team.name}</span>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    aria-label={t('notebooks.copyToTeam', { name: team.name })}
                    onClick={() => void copyTo(team.id)}
                  >
                    <Copy aria-hidden="true" strokeWidth={1.75} />
                    {t('notebooks.copy')}
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {failed ? (
          <p role="alert" className="text-sm text-destructive">
            {t('notebooks.copyFailed')}
          </p>
        ) : null}
        <Button variant="outline" className="self-start" onClick={onPrint}>
          <Printer aria-hidden="true" strokeWidth={1.75} />
          {t('notebooks.print')}
        </Button>
      </SheetContent>
    </Sheet>
  );
}

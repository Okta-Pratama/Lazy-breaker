import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { PageRow } from '../lib/book-session';

/** Bab, urutan, dan penghapusan satu halaman. */
export function PageSheet({
  page,
  number,
  total,
  onClose,
  onChapter,
  onMove,
  onRemove,
}: {
  page: PageRow | null;
  number: number;
  total: number;
  onClose: () => void;
  onChapter: (chapter: string | null) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={page !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <SheetContent>
        <SheetTitle>{t('notebooks.arrange')}</SheetTitle>
        <SheetDescription className="-mt-4">
          {t('notebooks.position', { number, total })}
        </SheetDescription>
        {page ? (
          <>
            <ChapterForm key={page.id} chapter={page.chapter} onSave={onChapter} />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={number === 1} onClick={() => onMove(-1)}>
                <ArrowUp aria-hidden="true" strokeWidth={1.75} />
                {t('notebooks.moveEarlier')}
              </Button>
              <Button variant="outline" disabled={number === total} onClick={() => onMove(1)}>
                <ArrowDown aria-hidden="true" strokeWidth={1.75} />
                {t('notebooks.moveLater')}
              </Button>
            </div>
            <Button
              variant="ghost"
              className="-ml-3 self-start text-destructive"
              disabled={total === 1}
              onClick={onRemove}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('notebooks.removePage')}
            </Button>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ChapterForm({
  chapter,
  onSave,
}: {
  chapter: string | null;
  onSave: (chapter: string | null) => void;
}) {
  const { t } = useTranslation();
  const [value, setValue] = useState(chapter ?? '');
  const submit = (e: SyntheticEvent) => {
    e.preventDefault();
    onSave(value.trim() || null);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label={t('notebooks.chapter')}
            value={value}
            maxLength={120}
            onChange={(e) => setValue(e.target.value)}
          />
        </div>
        <Button type="submit" variant="outline" disabled={value.trim() === (chapter ?? '')}>
          {t('workspace.save')}
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">{t('notebooks.chapterHint')}</p>
    </form>
  );
}

import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outline } from 'react-pdf';

/**
 * Daftar isi dari outline PDF. Harus dirender di dalam `<Document>` react-pdf
 * (konteks tetap mengalir walau Sheet memakai portal).
 */
export function OutlinePanel({
  open,
  onOpenChange,
  onJump,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onJump: (page: number) => void;
}) {
  const { t } = useTranslation();
  const [empty, setEmpty] = useState(false);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-[min(22rem,100vw)] overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))]"
      >
        <SheetTitle>{t('books.reader.outline')}</SheetTitle>
        <SheetDescription className="sr-only">{t('books.reader.outline')}</SheetDescription>
        {empty ? (
          <p className="text-sm text-muted-foreground">{t('books.reader.noOutline')}</p>
        ) : null}
        <Outline
          className="text-sm [&_a]:block [&_a]:rounded-md [&_a]:px-2 [&_a]:py-2 [&_a:hover]:bg-secondary [&_ul_ul]:pl-4"
          onLoadSuccess={(outline) => setEmpty(!outline || outline.length === 0)}
          onLoadError={() => setEmpty(true)}
          onItemClick={({ pageNumber }) => {
            onJump(pageNumber);
            onOpenChange(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

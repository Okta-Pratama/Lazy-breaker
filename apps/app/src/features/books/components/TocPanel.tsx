import { cn, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import type { TocItem } from '@/vendor/foliate-js/epub.js';

/** Daftar isi EPUB (nav/NCX), bertingkat; bab yang sedang dibaca ditandai. */
export function TocPanel({
  open,
  onOpenChange,
  items,
  current,
  onJump,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: TocItem[];
  /** `href` item daftar isi yang sedang dibaca. */
  current: string | null;
  onJump: (href: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-[min(22rem,100vw)] overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))]"
      >
        <SheetTitle>{t('books.reader.outline')}</SheetTitle>
        <SheetDescription className="sr-only">{t('books.reader.outline')}</SheetDescription>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('books.reader.noOutline')}</p>
        ) : (
          <nav aria-label={t('books.reader.outline')}>
            <TocList
              items={items}
              current={current}
              onJump={(href) => {
                onJump(href);
                onOpenChange(false);
              }}
            />
          </nav>
        )}
      </SheetContent>
    </Sheet>
  );
}

function TocList({
  items,
  current,
  onJump,
}: {
  items: TocItem[];
  current: string | null;
  onJump: (href: string) => void;
}) {
  return (
    <ul className="flex flex-col text-sm [&_ul]:pl-4">
      {items.map((item, index) => (
        <li key={`${item.href}-${String(index)}`}>
          <button
            type="button"
            aria-current={item.href === current ? 'location' : undefined}
            className={cn(
              'block w-full rounded-md px-2 py-2 text-left hover:bg-secondary',
              item.href === current && 'bg-accent font-semibold text-accent-foreground',
            )}
            onClick={() => onJump(item.href)}
          >
            {item.label.trim() || '…'}
          </button>
          {item.subitems?.length ? (
            <TocList items={item.subitems} current={current} onJump={onJump} />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

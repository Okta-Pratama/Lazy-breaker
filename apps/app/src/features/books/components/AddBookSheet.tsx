import { newId, type RowOf } from '@lazy-breaker/core';
import {
  Button,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { Loader2, Upload } from 'lucide-react';
import { useId, useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { useOnline } from '@/shared/use-online';
import {
  addCatalogBook,
  addLinkBook,
  addUploadedBook,
  formatFromUrl,
  type AddBookFailure,
} from '../lib/add-book';
import { useCatalog } from '../lib/hooks';
import { extractMetadata } from '../lib/metadata';

type Tab = 'upload' | 'catalog' | 'link';

export function AddBookSheet({
  open,
  onOpenChange,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: (book: RowOf<'books'>) => void;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>('upload');
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[90dvh] max-w-lg overflow-y-auto">
        <SheetTitle>{t('books.add.title')}</SheetTitle>
        <SheetDescription>{t('books.add.description')}</SheetDescription>
        <ChoiceGroup<Tab>
          name="add-book-tab"
          legend={t('books.views.label')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'upload', labelKey: 'books.add.tabs.upload' },
            { value: 'catalog', labelKey: 'books.add.tabs.catalog' },
            { value: 'link', labelKey: 'books.add.tabs.link' },
          ]}
        />
        <div className="mt-2">
          {tab === 'upload' ? <UploadTab onAdded={onAdded} /> : null}
          {tab === 'catalog' ? <CatalogTab onAdded={onAdded} /> : null}
          {tab === 'link' ? <LinkTab onAdded={onAdded} /> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function UploadTab({ onAdded }: { onAdded: (book: RowOf<'books'>) => void }) {
  const inputId = useId();
  const { t } = useTranslation();
  const { books, session } = useData();
  const repo = useRepository('books');
  const platform = usePlatform();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AddBookFailure | null>(null);

  async function upload(file: File) {
    if (!repo || !session) return;
    setBusy(true);
    setError(null);
    const result = await addUploadedBook(file, {
      books: repo,
      storage: books.storage,
      cache: platform.bookFiles,
      extract: extractMetadata,
      userId: session.userId,
      newId: () => newId(Date.now()),
      now: Date.now,
    });
    setBusy(false);
    if (result.ok) onAdded(result.book);
    else setError(result.reason);
  }

  return (
    <div className="flex flex-col gap-3">
      <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
        {busy ? (
          <Loader2 aria-hidden="true" className="size-6 animate-spin text-primary" />
        ) : (
          <Upload aria-hidden="true" className="size-6 text-muted-foreground" strokeWidth={1.75} />
        )}
        <span id={`${inputId}-label`} className="text-sm font-semibold">
          {busy ? t('books.add.upload.busy') : t('books.add.upload.label')}
        </span>
        <span id={`${inputId}-hint`} className="text-xs text-muted-foreground">
          {t('books.add.upload.hint')}
        </span>
        <input
          aria-labelledby={`${inputId}-label`}
          aria-describedby={`${inputId}-hint`}
          type="file"
          accept=".pdf,.epub,application/pdf,application/epub+zip"
          className="sr-only"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void upload(file);
          }}
        />
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`books.add.errors.${error}`)}
        </p>
      ) : null}
    </div>
  );
}

function CatalogTab({ onAdded }: { onAdded: (book: RowOf<'books'>) => void }) {
  const { t } = useTranslation();
  const online = useOnline();
  const repo = useRepository('books');
  const catalog = useCatalog(online);
  const [adding, setAdding] = useState<string | null>(null);

  if (!online)
    return <p className="text-sm text-muted-foreground">{t('books.add.catalog.offline')}</p>;
  if (catalog.isPending) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        {t('books.add.catalog.loading')}
      </p>
    );
  }
  if (catalog.isError)
    return (
      <p role="alert" className="text-sm">
        {t('books.add.catalog.error')}
      </p>
    );
  if (catalog.data.length === 0) {
    return <p className="text-sm text-muted-foreground">{t('books.add.catalog.empty')}</p>;
  }
  return (
    <ul className="flex flex-col divide-y">
      {catalog.data.map((entry) => (
        <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{entry.title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {entry.author ?? t('books.card.noAuthor')} · {entry.format.toUpperCase()}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={adding !== null || !repo}
            onClick={() => {
              if (!repo) return;
              setAdding(entry.id);
              void addCatalogBook(entry, repo)
                .then(onAdded)
                .finally(() => setAdding(null));
            }}
          >
            {t('books.add.catalog.add')}
          </Button>
        </li>
      ))}
    </ul>
  );
}

function LinkTab({ onAdded }: { onAdded: (book: RowOf<'books'>) => void }) {
  const { t } = useTranslation();
  const repo = useRepository('books');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [errors, setErrors] = useState<{ url?: string; title?: string }>({});

  function submit(event: SyntheticEvent) {
    event.preventDefault();
    const next: { url?: string; title?: string } = {};
    if (!/^https?:\/\/\S+$/i.test(url.trim())) next.url = t('books.add.errors.url');
    if (!title.trim()) next.title = t('books.add.errors.title');
    setErrors(next);
    if (next.url || next.title || !repo) return;
    void addLinkBook(
      {
        url: url.trim(),
        title: title.trim(),
        author: author.trim() || null,
        format: formatFromUrl(url.trim()),
      },
      repo,
    ).then(onAdded);
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
      <TextField
        label={t('books.add.link.url')}
        hint={t('books.add.link.urlHint')}
        type="url"
        inputMode="url"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        error={errors.url ?? null}
      />
      <TextField
        label={t('books.add.link.title')}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={errors.title ?? null}
      />
      <TextField
        label={t('books.add.link.author')}
        value={author}
        onChange={(e) => setAuthor(e.target.value)}
      />
      <Button type="submit" className="self-start">
        {t('books.add.link.submit')}
      </Button>
    </form>
  );
}

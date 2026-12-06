import { bookCatalogUpdateSchema, type BookCatalogUpdate } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';

/** Ubah judul & penulis buku katalog (khusus admin). File tidak bisa diganti dari sini. */
export function CatalogForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: BookCatalogUpdate;
  /** Pemanggil menutup form setelah tersimpan (bisa menunggu password admin dulu). */
  onSave: (input: BookCatalogUpdate) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(initial.title);
  const [author, setAuthor] = useState(initial.author ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const parsed = bookCatalogUpdateSchema.safeParse({
      title,
      author: author.trim() || null,
    });
    if (!parsed.success) {
      setError(t('books.admin.errors.title'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await onSave(parsed.data);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="flex flex-col gap-3 py-3" onSubmit={(e) => void submit(e)} noValidate>
      <TextField
        label={t('books.admin.fields.title')}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        error={error}
      />
      <TextField
        label={t('books.admin.fields.author')}
        value={author}
        onChange={(e) => setAuthor(e.target.value)}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {t('books.admin.save')}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t('books.admin.cancel')}
        </Button>
      </div>
    </form>
  );
}

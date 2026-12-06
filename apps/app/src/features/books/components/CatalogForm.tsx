import { bookCatalogInputSchema } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import type { Draft } from '../lib/catalog-draft';

/** Form tambah/ubah entri katalog bersama (khusus admin). */
export function CatalogForm({
  initial,
  onSave,
  onCancel,
}: {
  initial: Draft;
  onSave: (input: ReturnType<typeof bookCatalogInputSchema.parse>) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<{ title?: string; url?: string; save?: string }>({});
  const [busy, setBusy] = useState(false);

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const parsed = bookCatalogInputSchema.safeParse({
      title: draft.title,
      author: draft.author.trim() || null,
      format: draft.format,
      external_url: draft.external_url.trim(),
      cover_url: null,
    });
    if (!parsed.success) {
      const fields = new Set(parsed.error.issues.map((i) => String(i.path[0])));
      setErrors({
        title: fields.has('title') ? t('books.catalog.errors.title') : undefined,
        url: fields.has('external_url') ? t('books.catalog.errors.url') : undefined,
      });
      return;
    }
    setBusy(true);
    try {
      await onSave(parsed.data);
    } catch {
      setErrors({ save: t('books.catalog.errors.save') });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border p-4"
      onSubmit={(e) => void submit(e)}
      noValidate
    >
      <TextField
        label={t('books.catalog.fields.title')}
        value={draft.title}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
        error={errors.title ?? null}
      />
      <TextField
        label={t('books.catalog.fields.author')}
        value={draft.author}
        onChange={(e) => setDraft({ ...draft, author: e.target.value })}
      />
      <TextField
        label={t('books.catalog.fields.url')}
        type="url"
        value={draft.external_url}
        onChange={(e) => setDraft({ ...draft, external_url: e.target.value })}
        error={errors.url ?? null}
      />
      <ChoiceGroup<'pdf' | 'epub'>
        name="catalog-format"
        legend={t('books.catalog.fields.format')}
        value={draft.format}
        onChange={(format) => setDraft({ ...draft, format })}
        options={[
          { value: 'pdf', label: 'PDF' },
          { value: 'epub', label: 'EPUB' },
        ]}
      />
      {errors.save ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.save}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {t('books.catalog.save')}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t('books.catalog.cancel')}
        </Button>
      </div>
    </form>
  );
}

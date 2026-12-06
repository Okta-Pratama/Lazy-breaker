import { newId, type BookCatalogRow, type BookCatalogUpdate, type RowOf } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useOnline } from '@/shared/use-online';
import {
  addCatalogBook,
  catalogFailure,
  uploadCatalogBook,
  type CatalogUploadFailure,
} from '../lib/add-book';
import {
  forgetAdminConfirmation,
  isAdminConfirmed,
  markAdminConfirmed,
} from '../lib/admin-confirm';
import { useCatalog, useIsCatalogAdmin } from '../lib/hooks';
import { extractMetadata } from '../lib/metadata';
import { AdminPasswordForm } from './AdminPasswordForm';
import { CatalogForm } from './CatalogForm';

/** Perubahan katalog oleh admin; `denied` = server menolak, password perlu dimasukkan lagi. */
type AdminTask = () => Promise<'done' | 'denied'>;

/**
 * Tambah buku = pilih dari katalog (About #62). Admin melihat juga unggah, ubah, dan hapus di
 * layar yang sama; setiap perubahan katalog butuh password admin dalam 15 menit (About #64).
 */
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
  const online = useOnline();
  const isAdmin = useIsCatalogAdmin();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[90dvh] max-w-lg overflow-y-auto">
        <SheetTitle>{t('books.add.title')}</SheetTitle>
        <SheetDescription>
          {t(isAdmin ? 'books.add.descriptionAdmin' : 'books.add.description')}
        </SheetDescription>
        <div className="mt-3">
          {online ? (
            <CatalogPanel isAdmin={isAdmin} onAdded={onAdded} />
          ) : (
            <p className="text-sm text-muted-foreground">{t('books.add.catalog.offline')}</p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function CatalogPanel({
  isAdmin,
  onAdded,
}: {
  isAdmin: boolean;
  onAdded: (book: RowOf<'books'>) => void;
}) {
  const { t } = useTranslation();
  const { books, session } = useData();
  const repo = useRepository('books');
  const catalog = useCatalog(true);
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState<string | null>(null);
  const [waiting, setWaiting] = useState<AdminTask | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<BookCatalogRow | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['book-catalog'] });

  async function runAdmin(task: AdminTask) {
    if (!session) return;
    setAdminError(null);
    if (!isAdminConfirmed(session.userId)) {
      setWaiting(() => task);
      return;
    }
    if ((await task()) === 'denied') {
      forgetAdminConfirmation();
      setWaiting(() => task);
    }
  }

  async function passwordConfirmed() {
    if (!session || !waiting) return;
    markAdminConfirmed(session.userId);
    const task = waiting;
    setWaiting(null);
    // Password benar tetapi server tetap menolak: akun ini (sudah) bukan admin.
    if ((await task()) === 'denied') setAdminError(t('books.admin.errors.notAdmin'));
  }

  const saveTask =
    (id: string, input: BookCatalogUpdate): AdminTask =>
    async () => {
      try {
        await books.catalog.update(id, input);
      } catch (error) {
        if (catalogFailure(error) === 'forbidden') return 'denied';
        setAdminError(t('books.admin.errors.save'));
        return 'done';
      }
      setEditing(null);
      await refresh();
      return 'done';
    };

  const deleteTask =
    (entry: BookCatalogRow): AdminTask =>
    async () => {
      try {
        await books.catalog.remove(entry.id);
      } catch (error) {
        if (catalogFailure(error) === 'forbidden') return 'denied';
        setAdminError(t('books.admin.errors.save'));
        return 'done';
      }
      await refresh();
      return 'done';
    };

  let list;
  if (catalog.isPending) {
    list = (
      <p role="status" className="text-sm text-muted-foreground">
        {t('books.add.catalog.loading')}
      </p>
    );
  } else if (catalog.isError) {
    list = (
      <p role="alert" className="text-sm">
        {t('books.add.catalog.error')}
      </p>
    );
  } else if (catalog.data.length === 0) {
    list = (
      <p className="text-sm text-muted-foreground">
        {t(isAdmin ? 'books.add.catalog.emptyAdmin' : 'books.add.catalog.empty')}
      </p>
    );
  } else {
    list = (
      <ul className="flex flex-col divide-y">
        {catalog.data.map((entry) => (
          <li key={entry.id} className="py-2">
            {editing === entry.id ? (
              <CatalogForm
                initial={{ title: entry.title, author: entry.author }}
                onCancel={() => setEditing(null)}
                onSave={(input) => runAdmin(saveTask(entry.id, input))}
              />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{entry.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {entry.author ?? t('books.card.noAuthor')} · {entry.format.toUpperCase()}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {isAdmin ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={t('books.admin.editLabel', { title: entry.title })}
                        onClick={() => setEditing(entry.id)}
                      >
                        {t('books.admin.edit')}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        aria-label={t('books.admin.deleteLabel', { title: entry.title })}
                        onClick={() => setDeleting(entry)}
                      >
                        {t('books.admin.delete')}
                      </Button>
                    </>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={t('books.add.catalog.addLabel', { title: entry.title })}
                    disabled={adding !== null || !repo}
                    onClick={() => {
                      if (!repo) return;
                      setAdding(entry.id);
                      setAdminError(null);
                      void addCatalogBook(entry, repo)
                        .then(onAdded)
                        .catch((error: unknown) => {
                          console.error('Gagal menambah buku ke pustaka', error);
                          setAdminError(t('books.add.catalog.addFailed'));
                        })
                        .finally(() => setAdding(null));
                    }}
                  >
                    {t('books.add.catalog.add')}
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {isAdmin ? <AdminUpload run={runAdmin} onUploaded={refresh} /> : null}
      {waiting ? (
        <AdminPasswordForm
          onConfirmed={() => void passwordConfirmed()}
          onCancel={() => setWaiting(null)}
        />
      ) : null}
      {adminError ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {adminError}
        </p>
      ) : null}
      {list}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={t('books.admin.deleteTitle', { title: deleting?.title ?? '' })}
        description={t('books.admin.deleteDescription')}
        confirmLabel={t('books.admin.deleteYes')}
        cancelLabel={t('books.admin.cancel')}
        destructive
        onConfirm={() => {
          const entry = deleting;
          setDeleting(null);
          if (entry) void runAdmin(deleteTask(entry));
        }}
      />
    </div>
  );
}

type UploadMessage =
  { kind: 'error'; reason: CatalogUploadFailure } | { kind: 'done'; title: string };

function AdminUpload({
  run,
  onUploaded,
}: {
  run: (task: AdminTask) => Promise<void>;
  onUploaded: () => Promise<unknown>;
}) {
  const inputId = useId();
  const { t } = useTranslation();
  const { books } = useData();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<UploadMessage | null>(null);

  const uploadTask =
    (file: File): AdminTask =>
    async () => {
      setBusy(true);
      setMessage(null);
      const result = await uploadCatalogBook(file, {
        catalog: books.catalog,
        storage: books.storage,
        extract: extractMetadata,
        newId: () => newId(Date.now()),
      });
      setBusy(false);
      if (result.ok) {
        setMessage({ kind: 'done', title: result.entry.title });
        await onUploaded();
        return 'done';
      }
      if (result.reason === 'forbidden') return 'denied';
      setMessage({ kind: 'error', reason: result.reason });
      return 'done';
    };

  return (
    <div className="flex flex-col gap-2">
      <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-4 text-center has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
        {busy ? (
          <Loader2 aria-hidden="true" className="size-6 animate-spin text-primary" />
        ) : (
          <Upload aria-hidden="true" className="size-6 text-muted-foreground" strokeWidth={1.75} />
        )}
        <span id={`${inputId}-label`} className="text-sm font-semibold">
          {busy ? t('books.admin.upload.busy') : t('books.admin.upload.label')}
        </span>
        <span id={`${inputId}-hint`} className="text-xs text-muted-foreground">
          {t('books.admin.upload.hint')}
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
            if (file) void run(uploadTask(file));
          }}
        />
      </label>
      {message?.kind === 'error' ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`books.add.errors.${message.reason}`)}
        </p>
      ) : null}
      {message?.kind === 'done' ? (
        <p role="status" className="text-sm font-medium">
          {t('books.admin.upload.done', { title: message.title })}
        </p>
      ) : null}
    </div>
  );
}

import { locationPage, parseLocation, type RowOf } from '@lazy-breaker/core';
import type { Repository } from '@lazy-breaker/db';
import {
  Button,
  ConfirmDialog,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { useLocationLabel } from '../lib/annotation-labels';
import { useUiSettings, useUpdateUiSettings } from '../lib/hooks';

import { HIGHLIGHT_COLORS } from '../lib/highlight-colors';

type Annotation = RowOf<'book_annotations'>;
type Kind = Annotation['kind'];

/** Posisi pembaca saat ini, untuk catatan baru ("Halaman 12" / "Posisi ini (34%)"). */
export interface NotePosition {
  location: string;
  label: string;
}

/** Urutan bawaan: nomor halaman PDF; catatan umum (`book`) paling atas. */
function byPage(a: string, b: string): number {
  return (locationPage(parseLocation(a)) ?? 0) - (locationPage(parseLocation(b)) ?? 0);
}

/**
 * Panel samping catatan/highlight/bookmark (port tata letak `NotesPanel` Insbook, data ditulis
 * ulang ke `book_annotations`). Catatan bisa untuk posisi ini atau seluruh buku (`book`).
 * Dipakai reader PDF (lokasi `page:N`) dan EPUB (lokasi CFI).
 */
export function NotesPanel({
  open,
  onOpenChange,
  bookId,
  position,
  annotations,
  onJump,
  compare = byPage,
  describe,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookId: string;
  position: NotePosition;
  annotations: Annotation[];
  onJump: (location: string) => void;
  /** Urutan item di daftar. */
  compare?: (a: string, b: string) => number;
  /** Label lokasi item; bawaan: "Hal. N" / "Catatan umum" / "Posisi di buku". */
  describe?: (location: string) => string;
}) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Kind>('note');
  const [deleting, setDeleting] = useState<Annotation | null>(null);
  const repo = useRepository('book_annotations');
  const locationLabel = useLocationLabel();
  const label = describe ?? locationLabel;
  const { ui } = useUiSettings();

  const items = annotations
    .filter((a) => a.kind === tab)
    .sort((a, b) => compare(a.location, b.location));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-[min(24rem,100vw)] overflow-y-auto pt-[max(1rem,env(safe-area-inset-top))]"
      >
        <SheetTitle>{t('books.notes.title')}</SheetTitle>
        <SheetDescription className="sr-only">{t('books.notes.title')}</SheetDescription>
        <ChoiceGroup<Kind>
          name="notes-tab"
          legend={t('books.views.label')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'note', labelKey: 'books.notes.tabs.note' },
            { value: 'highlight', labelKey: 'books.notes.tabs.highlight' },
            { value: 'bookmark', labelKey: 'books.notes.tabs.bookmark' },
          ]}
        />

        {tab === 'note' && repo ? (
          <NewNote bookId={bookId} position={position} repo={repo} />
        ) : null}
        {tab === 'highlight' ? <HighlightLabels labels={ui.highlightLabels} /> : null}

        {items.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">{t(`books.notes.empty.${tab}`)}</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {items.map((item) => {
              const target = parseLocation(item.location);
              const colorLabel = item.color ? ui.highlightLabels[item.color] : undefined;
              return (
                <li key={item.id} className="flex flex-col gap-1.5 rounded-md border p-3 text-sm">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {item.color ? (
                      <span
                        aria-hidden="true"
                        className="size-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                    ) : null}
                    <span>{label(item.location)}</span>
                    {colorLabel ? <span>· {colorLabel}</span> : null}
                  </div>
                  {item.excerpt ? <p className="line-clamp-4 italic">“{item.excerpt}”</p> : null}
                  {item.note ? <p className="whitespace-pre-wrap">{item.note}</p> : null}
                  <div className="flex gap-1">
                    {target && target.kind !== 'book' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          onJump(item.location);
                          onOpenChange(false);
                        }}
                      >
                        {target.kind === 'cfi'
                          ? t('books.notes.jumpPosition')
                          : t('books.notes.jump')}
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => setDeleting(item)}
                    >
                      <Trash2 aria-hidden="true" strokeWidth={1.75} />
                      {t('books.notes.delete')}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <ConfirmDialog
          open={deleting !== null}
          onOpenChange={(next) => {
            if (!next) setDeleting(null);
          }}
          title={t('books.notes.deleteTitle')}
          confirmLabel={t('books.notes.deleteYes')}
          cancelLabel={t('books.notes.cancel')}
          destructive
          onConfirm={() => {
            if (deleting && repo) void repo.softDelete(deleting.id);
            setDeleting(null);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}

function NewNote({
  bookId,
  position,
  repo,
}: {
  bookId: string;
  position: NotePosition;
  repo: Repository<'book_annotations'>;
}) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [scope, setScope] = useState<'page' | 'book'>('page');

  function save(event: SyntheticEvent) {
    event.preventDefault();
    const note = text.trim();
    if (!note) return;
    void repo.create({
      book_id: bookId,
      kind: 'note',
      location: scope === 'book' ? 'book' : position.location,
      excerpt: null,
      note,
      color: null,
    });
    setText('');
  }

  return (
    <form onSubmit={save} className="mt-2 flex flex-col gap-2">
      <label htmlFor="new-note" className="text-sm font-medium">
        {t('books.notes.newLabel')}
      </label>
      <textarea
        id="new-note"
        rows={3}
        value={text}
        placeholder={t('books.notes.placeholder')}
        onChange={(e) => setText(e.target.value)}
        className="rounded-md border border-input bg-card p-2 text-sm"
      />
      <ChoiceGroup<'page' | 'book'>
        name="note-scope"
        legend={t('books.notes.scope')}
        value={scope}
        onChange={setScope}
        options={[
          { value: 'page', label: position.label },
          { value: 'book', labelKey: 'books.notes.general' },
        ]}
      />
      <Button type="submit" size="sm" className="self-start" disabled={!text.trim()}>
        {t('books.notes.save')}
      </Button>
    </form>
  );
}

/** Label per warna highlight; dulu di localStorage Insbook, sekarang tersinkron. */
function HighlightLabels({ labels }: { labels: Record<string, string> }) {
  const { t } = useTranslation();
  const updateUi = useUpdateUiSettings();

  function save(color: string, value: string) {
    const label = value.trim().slice(0, 40);
    // Label kosong = kembali ke nama warna bawaan, jadi kuncinya dibuang.
    updateUi((current) => ({
      highlightLabels: Object.fromEntries(
        Object.entries({ ...current.highlightLabels, [color]: label }).filter(
          ([, text]) => text !== '',
        ),
      ),
    }));
  }

  return (
    <fieldset className="mt-2 flex flex-col gap-2 rounded-md border p-3">
      <legend className="px-1 text-sm font-medium">{t('books.notes.labelsTitle')}</legend>
      {HIGHLIGHT_COLORS.map((color) => (
        <label key={color.value} className="flex items-center gap-2 text-sm">
          <span
            aria-hidden="true"
            className="size-4 shrink-0 rounded-full"
            style={{ backgroundColor: color.value }}
          />
          <span className="sr-only">
            {t('books.notes.labelFor', { color: t(`books.reader.highlight.${color.key}`) })}
          </span>
          <input
            // Label tersinkron dari perangkat lain: kunci berubah → kolom dimuat ulang dengan nilai baru
            // (defaultValue hanya dibaca sekali). Simpan terjadi saat blur, jadi ketikan sendiri aman.
            key={labels[color.value] ?? ''}
            defaultValue={labels[color.value] ?? ''}
            placeholder={t('books.notes.labelPlaceholder')}
            maxLength={40}
            onBlur={(e) => {
              if (e.target.value !== (labels[color.value] ?? '')) save(color.value, e.target.value);
            }}
            className="h-9 flex-1 rounded-md border border-input bg-card px-2 text-sm"
          />
        </label>
      ))}
    </fieldset>
  );
}

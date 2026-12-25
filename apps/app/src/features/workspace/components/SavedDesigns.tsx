import { SAVED_NAME_MAX, savedDesignSchema, type RowOf } from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  TextField,
} from '@lazy-breaker/ui';
import { useLiveRows } from '@lazy-breaker/db';
import { Component, Ellipsis, Pencil, Trash2 } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type RefObject,
  type ComponentProps,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { useUndoable } from '@/shared/use-undoable';
import type { DesignItem } from '../lib/design-items';
import { renderPreview } from '../lib/render';
import { useIsDark } from '@/shared/use-is-dark';

type SavedRow = RowOf<'design_components'>;

/** Bagian "Komponen saya" di panel Rancang (06 §4.7). */
export function SavedDesigns({
  selection,
  onSave,
  pickable,
}: {
  /** Nama yang sedang dipilih di papan; `null` = tidak ada yang bisa disimpan. */
  selection: string | null;
  /** Pesan bila gagal, `null` bila tersimpan. */
  onSave: (name: string) => Promise<string | null>;
  pickable: (item: DesignItem) => ComponentProps<'button'>;
}) {
  const { t } = useTranslation();
  const { db } = useData();
  const repo = useRepository('design_components');
  const undoable = useUndoable();
  const [naming, setNaming] = useState<SavedRow | 'new' | null>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const [deleting, setDeleting] = useState<SavedRow | null>(null);
  const rows = useLiveRows(async () => {
    const all = await db.rows('design_components').toArray();
    return all
      .filter((r) => r.deleted_at === null)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [db]);
  if (!rows) return null;

  return (
    <section aria-labelledby="design-saved">
      <div className="mb-2 flex min-h-8 items-center justify-between gap-2">
        <h2 id="design-saved" className="text-sm font-medium whitespace-nowrap">
          {t('workspace.design.saved.title')}
        </h2>
        {naming ? null : (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="-mr-2"
            disabled={selection === null}
            onClick={() => setNaming('new')}
          >
            {t('workspace.design.saved.add')}
          </Button>
        )}
      </div>
      {naming ? (
        <NameForm
          key={naming === 'new' ? 'new' : naming.id}
          field={nameField}
          initial={naming === 'new' ? (selection ?? '') : naming.name}
          onCancel={() => setNaming(null)}
          onSubmit={async (name) => {
            const problem = naming === 'new' ? await onSave(name) : null;
            if (naming !== 'new') await repo?.update(naming.id, { name });
            if (!problem) setNaming(null);
            return problem;
          }}
        />
      ) : null}
      {rows.length === 0 ? (
        naming ? null : (
          <p className="text-sm text-muted-foreground">{t('workspace.design.saved.empty')}</p>
        )
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {rows.map((row) => (
            <li key={row.id} className="group relative min-w-0">
              <button
                {...pickable({ type: 'saved', kind: row.id })}
                className="flex h-26 w-full min-w-0 flex-col rounded-lg border bg-card text-sm outline-none hover:border-muted-foreground/60 focus-visible:ring-4 focus-visible:ring-ring/30"
              >
                <Preview row={row} />
                <span className="w-full truncate px-2 pb-2 text-center">{row.name}</span>
              </button>
              <Menu>
                <MenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={t('workspace.design.saved.menu', { name: row.name })}
                    className="absolute top-1 right-1 grid size-7 place-items-center rounded-md bg-card text-muted-foreground outline-none group-hover:opacity-100 hover:bg-secondary hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:opacity-100 pointer-fine:opacity-0 max-lg:size-9"
                  >
                    <Ellipsis aria-hidden="true" strokeWidth={1.75} className="size-4" />
                  </button>
                </MenuTrigger>
                <MenuContent
                  align="end"
                  onCloseAutoFocus={(e) => {
                    if (!naming) return;
                    // Menu yang menutup merebut fokus dari kolom nama yang baru muncul.
                    e.preventDefault();
                    nameField.current?.focus();
                  }}
                >
                  <MenuItem onSelect={() => setNaming(row)}>
                    <Pencil aria-hidden="true" strokeWidth={1.75} />
                    {t('workspace.rename')}
                  </MenuItem>
                  <MenuItem destructive onSelect={() => setDeleting(row)}>
                    <Trash2 aria-hidden="true" strokeWidth={1.75} />
                    {t('workspace.delete')}
                  </MenuItem>
                </MenuContent>
              </Menu>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => (open ? undefined : setDeleting(null))}
        title={t('workspace.design.saved.deleteTitle')}
        description={t('workspace.design.saved.deleteText', { name: deleting?.name ?? '' })}
        confirmLabel={t('workspace.delete')}
        cancelLabel={t('workspace.cancel')}
        destructive
        onConfirm={() => {
          if (deleting && repo)
            void undoable(deleting.name, ['design_components'], () => repo.softDelete(deleting.id));
          setDeleting(null);
        }}
      />
    </section>
  );
}

function NameForm({
  field,
  initial,
  onSubmit,
  onCancel,
}: {
  field: RefObject<HTMLInputElement | null>;
  initial: string;
  onSubmit: (name: string) => Promise<string | null>;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(initial.slice(0, SAVED_NAME_MAX));
  const [problem, setProblem] = useState<string | null>(null);
  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (name.trim()) setProblem(await onSubmit(name.trim()));
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="mb-3 flex flex-col gap-2">
      <TextField
        ref={field}
        label={t('workspace.design.saved.name')}
        value={name}
        maxLength={SAVED_NAME_MAX}
        autoFocus
        autoComplete="off"
        error={problem}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return;
          // Di HP, Escape juga menutup lembarnya.
          e.stopPropagation();
          onCancel();
        }}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" size="sm" disabled={!name.trim()}>
          {t('workspace.save')}
        </Button>
      </div>
    </form>
  );
}

/** Gambar kecil isi komponen, mengikuti tema seperti papannya. */
function Preview({ row }: { row: SavedRow }): ReactNode {
  const dark = useIsDark();
  const [url, setUrl] = useState<string | null>(null);
  const { content } = row;
  useEffect(() => {
    let current: string | null = null;
    let cancelled = false;
    const saved = savedDesignSchema.safeParse(content);
    if (saved.success)
      renderPreview(saved.data, dark ? 'dark' : 'light').then(
        (blob) => {
          if (cancelled) return;
          current = URL.createObjectURL(blob);
          setUrl(current);
        },
        // Tanpa gambar, komponennya tetap bisa dipakai lewat namanya.
        (error: unknown) => console.warn('Gambar komponen gagal dibuat', error),
      );
    return () => {
      cancelled = true;
      if (current) URL.revokeObjectURL(current);
    };
  }, [content, dark]);
  return (
    <span className="relative grid min-h-0 flex-1 place-items-center">
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          className="absolute inset-y-2 h-[calc(100%-1rem)] w-full object-contain px-2 max-lg:px-9"
        />
      ) : (
        <Component aria-hidden="true" strokeWidth={1.75} className="size-5 text-muted-foreground" />
      )}
    </span>
  );
}

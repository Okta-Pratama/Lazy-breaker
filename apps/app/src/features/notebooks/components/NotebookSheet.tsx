import { COVERS, type Cover } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import {
  Button,
  cn,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { BookOpen, FileText, GraduationCap, Users, type LucideIcon } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { describeWhen } from '@/features/schedule';
import { COVER_CLASS } from '@/shared/cover';
import { SelectField } from '@/shared/SelectField';
import { SheetActions } from '@/shared/SheetActions';
import { TITLE_MAX, type NotebookInput } from '../lib/actions';
import type { NotebookRow } from '../lib/hooks';
import { TEMPLATE_COVER, TEMPLATES, type NotebookTemplate } from '../lib/templates';

const ICONS: Record<NotebookTemplate, LucideIcon> = {
  lecture: GraduationCap,
  prd: FileText,
  meeting: Users,
  blank: BookOpen,
};

/** Jadwal yang dicatati orang; tidur dan langkah persiapan tidak. */
const NOTED_KINDS: readonly string[] = ['once', 'routine', 'recurring'];

/** Buat buku baru atau ubah judul, sampul, dan jadwalnya. */
export function NotebookSheet({
  open,
  book,
  space,
  onClose,
  onSave,
}: {
  open: boolean;
  book?: NotebookRow;
  space: { id: string; kind: 'personal' | 'team' };
  onClose: () => void;
  onSave: (input: NotebookInput) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent>
        <SheetTitle>{t(book ? 'notebooks.edit' : 'notebooks.create')}</SheetTitle>
        <SheetDescription className="sr-only">{t('notebooks.createHint')}</SheetDescription>
        {open ? <Form {...{ book, space, onClose, onSave }} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function Form({ book, space, onClose, onSave }: Omit<Parameters<typeof NotebookSheet>[0], 'open'>) {
  const { t, i18n } = useTranslation();
  const { db, session } = useData();
  const [title, setTitle] = useState(book?.title ?? '');
  const [template, setTemplate] = useState<NotebookTemplate>(book?.template ?? 'lecture');
  const [pickedCover, setPickedCover] = useState<Cover | null>(book?.cover ?? null);
  const [link, setLink] = useState(
    book?.linked_event_id
      ? `event:${book.linked_event_id}`
      : book?.linked_meeting_id
        ? `meeting:${book.linked_meeting_id}`
        : '',
  );
  const [busy, setBusy] = useState(false);
  const cover = pickedCover ?? TEMPLATE_COVER[template];
  const userId = session?.userId;
  // Tautan jadwal hanya bisa diubah pembuat bukunya: jadwal orang lain tidak terbaca.
  const canLink = !book || book.user_id === userId;

  const choices = useLiveRows(async () => {
    const [events, meetings] = await Promise.all([
      db.rows('events').toArray(),
      space.kind === 'team'
        ? db.rows('space_meetings').where('space_id').equals(space.id).toArray()
        : [],
    ]);
    const when = (row: Parameters<typeof describeWhen>[0]) => describeWhen(row, i18n.language, t);
    return [
      ...meetings
        .filter((m) => m.deleted_at === null)
        .map((m) => ({ value: `meeting:${m.id}`, label: `${m.title} (${when(m)})` })),
      ...events
        .filter((e) => e.deleted_at === null && e.is_active && NOTED_KINDS.includes(e.kind))
        .map((e) => ({ value: `event:${e.id}`, label: `${e.title} (${when(e)})` })),
    ].sort((a, b) => a.label.localeCompare(b.label));
  }, [db, space.id, space.kind, i18n.language, t]);

  async function submit(e: SyntheticEvent) {
    e.preventDefault();
    setBusy(true);
    const [kind, id] = link.split(':');
    try {
      await onSave({
        title: title.trim() || t(`notebooks.untitled.${template}`),
        template,
        cover,
        linked_event_id: kind === 'event' && id ? id : null,
        linked_meeting_id: kind === 'meeting' && id ? id : null,
      });
    } finally {
      setBusy(false);
    }
  }

  const tile =
    'flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-input px-3 text-left text-sm font-medium transition-colors duration-200 outline-none hover:bg-secondary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring focus-visible:ring-2 focus-visible:ring-ring';
  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-6">
      {book ? null : (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t('notebooks.kind')}</legend>
          {/* Dalam rem: di layar sempit atau huruf besar ubinnya jadi satu kolom, bukan terpotong. */}
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-2">
            {TEMPLATES.map((id) => {
              const Icon = ICONS[id];
              return (
                <label key={id} className={cn(tile, template === id && 'border-primary bg-accent')}>
                  <input
                    type="radio"
                    name="notebook-template"
                    className="sr-only"
                    checked={template === id}
                    onChange={() => setTemplate(id)}
                  />
                  <Icon aria-hidden="true" className="size-[18px] shrink-0" strokeWidth={1.75} />
                  <span className="min-w-0 py-2.5">
                    {t(`notebooks.templates.${id}`)}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {t(`notebooks.about.${id}`)}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}
      <TextField
        label={t('notebooks.title')}
        value={title}
        maxLength={TITLE_MAX}
        placeholder={t(`notebooks.example.${template}`)}
        onChange={(e) => setTitle(e.target.value)}
      />
      {canLink && choices && choices.length > 0 ? (
        <div className="flex flex-col gap-2">
          <SelectField label={t('notebooks.link')} value={link} onChange={setLink}>
            <option value="">{t('notebooks.noLink')}</option>
            {choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </SelectField>
          <p className="text-sm text-muted-foreground">{t('notebooks.linkHint')}</p>
        </div>
      ) : null}
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('profile.cover')}</legend>
        <div className="grid grid-cols-4 gap-2">
          {COVERS.map((c) => (
            <label
              key={c}
              className={cn(
                'relative h-14 cursor-pointer overflow-hidden rounded-md border has-checked:ring-2 has-checked:ring-sky has-checked:ring-offset-2 has-checked:ring-offset-popover has-focus-visible:ring-4 has-focus-visible:ring-ring/30',
                COVER_CLASS[c],
              )}
            >
              <input
                type="radio"
                name="notebook-cover"
                className="sr-only"
                aria-label={t(`profile.covers.${c}`)}
                checked={cover === c}
                onChange={() => setPickedCover(c)}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <SheetActions>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t(book ? 'workspace.save' : 'workspace.create')}
        </Button>
      </SheetActions>
    </form>
  );
}

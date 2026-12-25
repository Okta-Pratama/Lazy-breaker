import { TEMPLATE_IDS, type TemplateId } from '@lazy-breaker/core';
import {
  Button,
  cn,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SheetActions } from '@/shared/SheetActions';
import { TITLE_MAX } from '../lib/actions';
import { TemplatePreview } from './TemplatePreview';

/** Buat whiteboard: judul (opsional) + salah satu dari 6 template (06 §3). */
export function NewWhiteboardSheet({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; template: TemplateId }) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent className="sm:max-w-2xl">
        <SheetTitle>{t('workspace.newTitle')}</SheetTitle>
        <SheetDescription className="sr-only">{t('workspace.chooseTemplate')}</SheetDescription>
        {open ? <NewForm onClose={onClose} onCreate={onCreate} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function NewForm({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (input: { title: string; template: TemplateId }) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [template, setTemplate] = useState<TemplateId>('blank');
  const [busy, setBusy] = useState(false);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const name =
        title.trim() ||
        t(template === 'blank' ? 'workspace.untitled' : `workspace.templates.${template}.name`);
      await onCreate({ title: name, template });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-6">
      <TextField
        label={t('workspace.nameLabel')}
        value={title}
        maxLength={TITLE_MAX}
        placeholder={t(`workspace.templates.${template}.example`)}
        onChange={(e) => setTitle(e.target.value)}
      />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('workspace.chooseTemplate')}</legend>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-2 sm:grid-cols-3">
          {TEMPLATE_IDS.map((id) => {
            return (
              <label
                key={id}
                className={cn(
                  // Di HP sebaris dengan gambar kecil, supaya tombol Buat tetap terlihat.
                  'flex min-h-12 cursor-pointer gap-3 rounded-md border bg-card p-1.5 text-sm transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring max-sm:items-center sm:flex-col sm:gap-1 sm:p-2.5',
                  template === id
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'hover:bg-secondary',
                )}
              >
                <input
                  type="radio"
                  name="whiteboard-template"
                  value={id}
                  checked={template === id}
                  onChange={() => setTemplate(id)}
                  className="sr-only"
                />
                <span className="max-sm:w-12 max-sm:shrink-0">
                  <TemplatePreview id={id} />
                </span>
                <span className="min-w-0 leading-snug font-medium sm:mt-1.5">
                  {t(`workspace.templates.${id}.name`)}
                </span>
                <span
                  className={cn(
                    'text-xs max-sm:hidden',
                    template === id ? 'opacity-80' : 'text-muted-foreground',
                  )}
                >
                  {t(`workspace.templates.${id}.description`)}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <SheetActions>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('workspace.create')}
        </Button>
      </SheetActions>
    </form>
  );
}

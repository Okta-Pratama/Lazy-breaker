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
import { TITLE_MAX } from '../lib/actions';
import { TEMPLATE_ICONS } from '../lib/template-icons';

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
      <SheetContent className="mx-auto max-h-[90dvh] w-full max-w-2xl overflow-y-auto">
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
      const name = title.trim() || t(`workspace.templates.${template}.name`);
      await onCreate({ title: name, template });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      <TextField
        label={t('workspace.nameLabel')}
        value={title}
        maxLength={TITLE_MAX}
        placeholder={t(`workspace.templates.${template}.name`)}
        onChange={(e) => setTitle(e.target.value)}
      />
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('workspace.chooseTemplate')}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TEMPLATE_IDS.map((id) => {
            const Icon = TEMPLATE_ICONS[id];
            return (
              <label
                key={id}
                className={cn(
                  'flex min-h-24 cursor-pointer flex-col gap-1 rounded-lg border bg-card p-4 text-sm transition-colors duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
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
                <Icon aria-hidden="true" strokeWidth={1.75} className="size-5" />
                <span className="font-medium">{t(`workspace.templates.${id}.name`)}</span>
                <span
                  className={cn(
                    'text-xs',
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
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t('workspace.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('workspace.create')}
        </Button>
      </div>
    </form>
  );
}

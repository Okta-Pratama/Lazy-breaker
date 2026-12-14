import { normalizeSpaceName, SPACE_COLORS } from '@lazy-breaker/core';
import {
  Button,
  cn,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';

/** Nama + warna ruang tim. Dipakai saat membuat ruang dan di pengaturan ruang. */
export function SpaceFields({
  name,
  color,
  onName,
  onColor,
}: {
  name: string;
  color: string;
  onName: (v: string) => void;
  onColor: (v: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      <TextField
        label={t('spaces.create.name')}
        value={name}
        maxLength={60}
        autoFocus
        onChange={(e) => onName(e.target.value)}
      />
      <fieldset>
        <legend className="text-sm font-medium">{t('spaces.create.color')}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SPACE_COLORS.map((c, i) => (
            <label key={c} className="relative cursor-pointer">
              <input
                type="radio"
                name="space-color"
                value={c}
                checked={color === c}
                onChange={() => onColor(c)}
                className="peer sr-only"
                aria-label={t('spaces.create.colorOption', { index: i + 1 })}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-9 place-items-center rounded-md text-white ring-offset-2 ring-offset-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
                  color === c && 'ring-2 ring-foreground',
                )}
                style={{ backgroundColor: c }}
              >
                {color === c ? <Check className="size-4" strokeWidth={2} /> : null}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

export function CreateSpaceSheet({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (spaceId: string) => void;
}) {
  const { t } = useTranslation();
  const { engine } = useData();
  const repo = useRepository('spaces');
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SPACE_COLORS[0]);
  const valid = normalizeSpaceName(name);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    if (!repo || !valid) return;
    const row = await repo.create({ kind: 'team', name: valid, color, settings: {} });
    setName('');
    // Server menambahkan pembuat sebagai owner; tarik segera agar anggota & peran tampil.
    void engine.syncNow();
    onCreated(row.id);
  };

  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent className="mx-auto w-full max-w-lg">
        <SheetTitle>{t('spaces.create.title')}</SheetTitle>
        <SheetDescription>{t('spaces.create.description')}</SheetDescription>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          <SpaceFields name={name} color={color} onName={setName} onColor={setColor} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {t('spaces.create.cancel')}
            </Button>
            <Button type="submit" disabled={!valid}>
              {t('spaces.create.submit')}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

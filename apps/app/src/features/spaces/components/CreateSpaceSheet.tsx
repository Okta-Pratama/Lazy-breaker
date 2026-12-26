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
import { SheetActions } from '@/shared/SheetActions';

/** Nama + warna ruang tim. Dipakai saat membuat ruang dan di pengaturan ruang. */
export function SpaceFields({
  name,
  color,
  current,
  nameMissing,
  autoFocus = false,
  onName,
  onColor,
}: {
  name: string;
  color: string;
  /** Warna yang sekarang dipakai: ruang lama bisa memakai warna di luar pilihan ini. */
  current?: string;
  /** Tombol simpan sudah ditekan padahal namanya masih kosong. */
  nameMissing: boolean;
  /** Hanya saat membuat; di pengaturan halamannya ikut melompat ke isian ini. */
  autoFocus?: boolean;
  onName: (v: string) => void;
  onColor: (v: string) => void;
}) {
  const { t } = useTranslation();
  const colors: string[] = [...SPACE_COLORS];
  if (current && !colors.includes(current)) colors.unshift(current);
  return (
    <>
      <TextField
        label={t('spaces.create.name')}
        placeholder={t('spaces.create.nameExample')}
        value={name}
        maxLength={60}
        autoFocus={autoFocus}
        error={nameMissing ? t('spaces.create.nameMissing') : null}
        onChange={(e) => onName(e.target.value)}
      />
      <fieldset>
        <legend className="text-sm font-medium">{t('spaces.create.color')}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {colors.map((c, i) => (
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
                  'grid size-11 place-items-center rounded-md text-white ring-offset-2 ring-offset-background peer-focus-visible:ring-2 peer-focus-visible:ring-ring',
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

interface CreateSpaceSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated: (spaceId: string) => void;
}

export function CreateSpaceSheet(props: CreateSpaceSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(next) => (next ? undefined : props.onClose())}>
      <SheetContent>
        <SheetTitle>{t('spaces.create.title')}</SheetTitle>
        <SheetDescription>{t('spaces.create.description')}</SheetDescription>
        {props.open ? <CreateForm {...props} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function CreateForm({ onClose, onCreated }: CreateSpaceSheetProps) {
  const { t } = useTranslation();
  const { engine } = useData();
  const repo = useRepository('spaces');
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(SPACE_COLORS[0]);
  const [missing, setMissing] = useState(false);

  const submit = async (e: SyntheticEvent) => {
    e.preventDefault();
    const valid = normalizeSpaceName(name);
    setMissing(!valid);
    if (!repo || !valid) return;
    const row = await repo.create({ kind: 'team', name: valid, color, settings: {} });
    // Server menambahkan pembuat sebagai owner; tarik segera agar anggota & peran tampil.
    void engine.syncNow();
    onCreated(row.id);
  };

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-6">
      <SpaceFields
        name={name}
        color={color}
        nameMissing={missing}
        autoFocus
        onName={(v) => {
          setName(v);
          setMissing(false);
        }}
        onColor={setColor}
      />
      <SheetActions>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('spaces.create.cancel')}
        </Button>
        <Button type="submit">{t('spaces.create.submit')}</Button>
      </SheetActions>
    </form>
  );
}

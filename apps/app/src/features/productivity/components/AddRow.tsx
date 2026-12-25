import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

/** Isian pendek dengan tombol "Tambah", di dalam formulir lain (Enter tidak ikut menyimpannya). */
export function AddRow({
  label,
  placeholder,
  value,
  maxLength,
  onChange,
  onAdd,
}: {
  label: string;
  placeholder: string;
  value: string;
  maxLength: number;
  onChange: (value: string) => void;
  onAdd: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex gap-2">
      <input
        aria-label={label}
        placeholder={placeholder}
        value={value}
        maxLength={maxLength}
        enterKeyHint="done"
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          onAdd();
        }}
        className="h-11 min-w-0 flex-1 rounded-md border border-input bg-card px-3.5 text-base transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
      />
      <Button type="button" variant="secondary" onClick={onAdd}>
        {t('focus.quick.add')}
      </Button>
    </div>
  );
}

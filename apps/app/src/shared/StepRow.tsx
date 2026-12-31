import { Button, ListRow } from '@lazy-breaker/ui';
import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/** Angka dengan tombol kurang dan tambah. */
export function StepRow({
  title,
  note,
  value,
  text,
  range,
  onChange,
}: {
  title: string;
  note?: string;
  value: number;
  text?: string;
  range: { min: number; max: number; step: number };
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  const shown = text ?? String(value);
  const step = (by: number) =>
    onChange(Math.min(range.max, Math.max(range.min, value + by * range.step)));
  return (
    <ListRow
      align="center"
      title={title}
      {...(note ? { note } : {})}
      control={
        <div
          role="group"
          aria-label={title}
          className="flex shrink-0 items-center rounded-md border border-input"
        >
          <Button
            variant="ghost"
            size="icon"
            className="text-sky"
            disabled={value <= range.min}
            aria-label={t('common.less', { name: title })}
            onClick={() => step(-1)}
          >
            <Minus aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <output className="min-w-10 text-center font-semibold tabular-nums">{shown}</output>
          <Button
            variant="ghost"
            size="icon"
            className="text-sky"
            disabled={value >= range.max}
            aria-label={t('common.more', { name: title })}
            onClick={() => step(1)}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
      }
    />
  );
}

import { Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back'] as const;
const MAX_DIGITS = 13;

/** Keypad nominal rupiah (12 §5): angka besar, ketukan cepat; keyboard fisik tetap bisa dipakai. */
export function Keypad({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const { t } = useTranslation();
  const press = (key: (typeof KEYS)[number]) => {
    const text = value === 0 ? '' : String(value);
    if (key === 'back') {
      onChange(Number(text.slice(0, -1) || '0'));
      return;
    }
    const next = `${text}${key}`.replace(/^0+/, '');
    if (next.length > MAX_DIGITS) return;
    onChange(Number(next || '0'));
  };
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label={t('finance.expense.keypad')}>
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => press(key)}
          aria-label={key === 'back' ? t('finance.expense.backspace') : undefined}
          className="flex h-12 items-center justify-center rounded-lg border bg-card text-base font-medium tabular-nums outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring active:bg-secondary"
        >
          {key === 'back' ? (
            <Delete aria-hidden="true" className="size-5" strokeWidth={1.75} />
          ) : (
            key
          )}
        </button>
      ))}
    </div>
  );
}

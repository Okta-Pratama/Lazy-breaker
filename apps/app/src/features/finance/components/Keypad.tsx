import { Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMediaQuery } from '@/shared/use-media-query';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back'] as const;
const MAX_DIGITS = 13;

/** Tombol angka untuk layar sentuh (12 §5): "000" mempersingkat nominal rupiah. */
export function Keypad({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const { t } = useTranslation();
  const typing = useMediaQuery('(pointer: fine)');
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
  if (typing) return null;
  return (
    <div className="-mt-3 grid grid-cols-3" role="group" aria-label={t('finance.keypad')}>
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => press(key)}
          aria-label={key === 'back' ? t('finance.backspace') : undefined}
          className="flex h-12 items-center justify-center rounded-md text-xl font-medium tabular-nums outline-none transition-[background-color,transform] duration-150 hover:bg-secondary active:bg-secondary focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]"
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

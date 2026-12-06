import { Button } from '@lazy-breaker/ui';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HIGHLIGHT_COLORS } from '../lib/highlight-colors';

const WIDTH = 244;

/**
 * Popup pilihan warna setelah teks diseleksi. `onPointerDown` dicegah supaya mengetuk
 * tombol tidak menghapus seleksi sebelum highlight tersimpan.
 */
export function SelectionPopup({
  anchor,
  labels,
  onPick,
  onCancel,
}: {
  anchor: { x: number; y: number };
  labels: Record<string, string>;
  onPick: (color: string) => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const left = Math.min(Math.max(8, anchor.x - WIDTH / 2), window.innerWidth - WIDTH - 8);
  const top = Math.min(anchor.y + 8, window.innerHeight - 64);

  return (
    <div
      role="toolbar"
      aria-label={t('books.reader.highlight.colors')}
      className="fixed z-50 flex items-center gap-1 rounded-full border bg-background p-1 shadow-lg"
      style={{ left, top, width: WIDTH }}
      onPointerDown={(e) => e.preventDefault()}
    >
      {HIGHLIGHT_COLORS.map((color) => {
        const name = t(`books.reader.highlight.${color.key}`);
        const custom = labels[color.value];
        return (
          <button
            key={color.value}
            type="button"
            aria-label={custom ? `${name}: ${custom}` : name}
            title={custom ?? name}
            className="size-11 rounded-full border-2 border-background ring-1 ring-border transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring"
            style={{ backgroundColor: color.value }}
            onClick={() => onPick(color.value)}
          />
        );
      })}
      <Button
        variant="ghost"
        size="icon"
        className="ml-auto"
        aria-label={t('books.reader.highlight.cancel')}
        onClick={onCancel}
      >
        <X aria-hidden="true" strokeWidth={1.75} />
      </Button>
    </div>
  );
}

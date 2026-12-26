import { READER_FONT_SIZE, type ReaderSettings } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader } from '@lazy-breaker/ui';
import { Minus, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import type { ReaderLook } from '../lib/epub-style';

const LINE_HEIGHTS = ['1.3', '1.5', '1.8', '2'] as const;
type LineHeightChoice = (typeof LINE_HEIGHTS)[number];

/** Pilihan spasi terdekat untuk nilai tersimpan (bisa saja diubah perangkat lain). */
function nearestLineHeight(value: number): LineHeightChoice {
  return LINE_HEIGHTS.reduce((best, option) =>
    Math.abs(Number(option) - value) < Math.abs(Number(best) - value) ? option : best,
  );
}

/** Pengaturan baca EPUB (07 §3.2); tersimpan di `user_settings.ui.reader`, ikut tersinkron. */
export function ReaderSettingsPanel({
  open,
  onOpenChange,
  settings,
  onChange,
  fixedLayout,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: ReaderLook;
  /**
   * Menerima fungsi pengubah, bukan nilai jadi: klik beruntun ("+" dua kali) dihitung dari nilai
   * terbaru, bukan dari nilai render yang sama.
   */
  onChange: (update: (current: ReaderSettings) => ReaderSettings) => void;
  /** Buku tata letak tetap (komik/buku gambar): huruf dan mode tidak bisa diubah. */
  fixedLayout: boolean;
}) {
  const { t } = useTranslation();
  const set = <K extends keyof ReaderSettings>(key: K, value: ReaderSettings[K]) =>
    onChange((current) => ({ ...current, [key]: value }));
  const sizeBy = (delta: number) =>
    onChange((current) => ({
      ...current,
      fontSize: Math.min(
        READER_FONT_SIZE.max,
        Math.max(READER_FONT_SIZE.min, current.fontSize + delta),
      ),
    }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-[min(24rem,100vw)] flex-col gap-5 overflow-y-auto"
      >
        <SheetHeader closeLabel={t('common.close')}>{t('books.reader.settings.title')}</SheetHeader>
        <SheetDescription className={fixedLayout ? 'text-sm' : 'sr-only'}>
          {fixedLayout ? t('books.reader.settings.fixedLayout') : t('books.reader.settings.title')}
        </SheetDescription>

        <ChoiceGroup<ReaderLook['theme']>
          name="reader-theme"
          legend={t('books.reader.settings.theme')}
          value={settings.theme}
          onChange={(value) => set('theme', value)}
          options={[
            { value: 'light', labelKey: 'books.reader.settings.themes.light' },
            { value: 'sepia', labelKey: 'books.reader.settings.themes.sepia' },
            { value: 'dark', labelKey: 'books.reader.settings.themes.dark' },
          ]}
        />

        {fixedLayout ? null : (
          <>
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-sm font-medium">
                {t('books.reader.settings.fontSize')}
              </legend>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t('books.reader.settings.smaller')}
                  disabled={settings.fontSize <= READER_FONT_SIZE.min}
                  onClick={() => sizeBy(-READER_FONT_SIZE.step)}
                >
                  <Minus aria-hidden="true" strokeWidth={1.75} />
                </Button>
                <output aria-live="polite" className="w-14 text-center text-sm tabular-nums">
                  {settings.fontSize}%
                </output>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={t('books.reader.settings.larger')}
                  disabled={settings.fontSize >= READER_FONT_SIZE.max}
                  onClick={() => sizeBy(READER_FONT_SIZE.step)}
                >
                  <Plus aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </div>
            </fieldset>

            <ChoiceGroup<ReaderSettings['fontFamily']>
              name="reader-font"
              legend={t('books.reader.settings.fontFamily')}
              value={settings.fontFamily}
              onChange={(value) => set('fontFamily', value)}
              options={[
                { value: 'publisher', labelKey: 'books.reader.settings.fonts.publisher' },
                { value: 'serif', labelKey: 'books.reader.settings.fonts.serif' },
                { value: 'sans', labelKey: 'books.reader.settings.fonts.sans' },
              ]}
            />

            <ChoiceGroup<LineHeightChoice>
              name="reader-line-height"
              legend={t('books.reader.settings.lineHeight')}
              value={nearestLineHeight(settings.lineHeight)}
              onChange={(value) => set('lineHeight', Number(value))}
              options={LINE_HEIGHTS.map((value) => ({
                value,
                label: value.replace('.', ','),
              }))}
            />

            <ChoiceGroup<ReaderSettings['margin']>
              name="reader-margin"
              legend={t('books.reader.settings.margin')}
              value={settings.margin}
              onChange={(value) => set('margin', value)}
              options={[
                { value: 'narrow', labelKey: 'books.reader.settings.margins.narrow' },
                { value: 'normal', labelKey: 'books.reader.settings.margins.normal' },
                { value: 'wide', labelKey: 'books.reader.settings.margins.wide' },
              ]}
            />

            <ChoiceGroup<ReaderSettings['flow']>
              name="reader-flow"
              legend={t('books.reader.settings.flow')}
              value={settings.flow}
              onChange={(value) => set('flow', value)}
              options={[
                { value: 'paginated', labelKey: 'books.reader.settings.flows.paginated' },
                { value: 'scrolled', labelKey: 'books.reader.settings.flows.scrolled' },
              ]}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { FileCode2, FileImage, FileJson, Image, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ExportFormat } from '../lib/export';

const FORMATS: { format: ExportFormat; icon: LucideIcon }[] = [
  { format: 'png', icon: Image },
  { format: 'svg', icon: FileImage },
  { format: 'blb', icon: FileJson },
  { format: 'excalidraw', icon: FileCode2 },
];

/** Pilihan format ekspor (06 §6); file disimpan lewat FileExportPort platform. */
export function ExportSheet({
  open,
  onClose,
  onExport,
}: {
  open: boolean;
  onClose: () => void;
  onExport: (format: ExportFormat) => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent className="mx-auto w-full max-w-lg">
        <SheetTitle>{t('workspace.exportSheet.title')}</SheetTitle>
        <SheetDescription>{t('workspace.exportSheet.description')}</SheetDescription>
        <ul className="mt-2 flex flex-col gap-2">
          {FORMATS.map(({ format, icon: Icon }) => (
            <li key={format}>
              <button
                type="button"
                onClick={() => onExport(format)}
                className="flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left outline-none transition-colors duration-150 hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {t(`workspace.exportSheet.formats.${format}.name`)}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {t(`workspace.exportSheet.formats.${format}.description`)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </SheetContent>
    </Sheet>
  );
}

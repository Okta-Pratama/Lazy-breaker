import type { EditScope } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';

/** Pilihan "Hanya kejadian ini / Ini dan berikutnya / Semua kejadian" (03 §3.4). */
export function ScopeSheet({
  open,
  mode,
  allowThis,
  onPick,
  onClose,
}: {
  open: boolean;
  mode: 'edit' | 'delete';
  /** "Hanya kejadian ini" hanya bisa mengubah jam & durasi. */
  allowThis: boolean;
  onPick: (scope: EditScope) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="mx-auto max-w-lg">
        <SheetTitle>
          {mode === 'edit' ? t('schedule.scope.editTitle') : t('schedule.scope.deleteTitle')}
        </SheetTitle>
        <SheetDescription>{t('schedule.scope.description')}</SheetDescription>
        <div className="mt-4 flex flex-col gap-2">
          {(['this', 'following', 'all'] as const).map((scope) => (
            <Button
              key={scope}
              variant={mode === 'delete' ? 'outline' : scope === 'all' ? 'default' : 'outline'}
              disabled={scope === 'this' && !allowThis}
              onClick={() => onPick(scope)}
            >
              {t(`schedule.scope.${scope}`)}
            </Button>
          ))}
          {!allowThis ? (
            <p className="text-xs text-muted-foreground">{t('schedule.scope.thisOnlyTime')}</p>
          ) : null}
          <Button variant="ghost" onClick={onClose}>
            {t('schedule.form.cancel')}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

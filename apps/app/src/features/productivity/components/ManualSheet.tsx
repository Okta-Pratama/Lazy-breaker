import { validateManualEntry, type DayOptions, type RowOf } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGuardSettings } from '@/app/data/guard-settings';
import { formatMinutes } from '@/shared/format-minutes';
import { SheetActions } from '@/shared/SheetActions';
import { draftTimes, newLogDraft } from '../lib/log-draft';
import { formatSpent } from '../lib/spent';
import { LogFields } from './LogFields';

export interface ManualInput {
  activityTypeId: string;
  startedAt: Date;
  endedAt: Date;
  note: string | null;
}

interface ManualSheetProps {
  open: boolean;
  types: RowOf<'activity_types'>[];
  /** Jenis yang terakhir dipakai. */
  typeId: string;
  options: DayOptions;
  onClose: () => void;
  onSave: (input: ManualInput) => Promise<void>;
}

/** Catat manual (05 §3): pekerjaan yang timernya lupa dinyalakan. */
export function ManualSheet(props: ManualSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(o) => (o ? undefined : props.onClose())}>
      <SheetContent>
        <SheetTitle>{t('focus.manual.title')}</SheetTitle>
        <SheetDescription className="sr-only">{t('focus.manual.prompt')}</SheetDescription>
        {props.open ? <ManualForm {...props} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function ManualForm({ types, typeId, options, onClose, onSave }: ManualSheetProps) {
  const { t } = useTranslation();
  const guard = useGuardSettings();
  const [draft, setDraft] = useState(() => newLogDraft(new Date(), options.timeZone, typeId));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const times = draftTimes(draft, options.timeZone);
  const seconds = times ? (times.endedAt.getTime() - times.startedAt.getTime()) / 1000 : 0;

  const problem = (): string | null => {
    if (!times) return 'invalid';
    if (seconds < 60) return 'order';
    const check = validateManualEntry({
      startedAt: times.startedAt,
      durationMinutes: Math.round(seconds / 60),
      now: new Date(),
    });
    return check.ok ? null : check.error;
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        const found = problem();
        setError(found);
        if (found || !times) return;
        setBusy(true);
        void onSave({
          activityTypeId: draft.typeId,
          ...times,
          note: draft.note.trim() || null,
        }).finally(() => setBusy(false));
      }}
    >
      <LogFields
        draft={draft}
        onChange={(next) => {
          setDraft(next);
          setError(null);
        }}
        types={types}
        label={t('focus.log.wasLabel')}
        length={seconds > 0 ? formatSpent(seconds, t) : null}
        error={error ? t(`focus.manual.errors.${error}`) : null}
      />
      {guard?.enabled ? (
        <p className="text-sm text-muted-foreground">
          {t('focus.manual.cap', { time: formatMinutes(guard.earn.manualCountCapMinutes, t) })}
        </p>
      ) : null}
      <SheetActions>
        <Button type="button" variant="outline" onClick={onClose}>
          {t('focus.cancel')}
        </Button>
        <Button type="submit" disabled={busy}>
          {t('focus.save')}
        </Button>
      </SheetActions>
    </form>
  );
}

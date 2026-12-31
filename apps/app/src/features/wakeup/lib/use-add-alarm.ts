import type { LocalDay } from '@lazy-breaker/core';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useRepository } from '@/app/data/hooks';
import { useScheduleContext } from '@/features/schedule';
import { defaultDraft, draftToRow } from './alarm-draft';
import { useWakeSettings } from './hooks';

export interface NewAlarm {
  label: string;
  time: string;
  /** Hari ISO 1-7; kosong = sekali, pada `day`. */
  weekly: readonly number[];
  day: LocalDay | null;
}

/** Menambah alarm tanpa formulir, dengan suara dan tantangan bawaan. */
export function useAddAlarm(): ((alarm: NewAlarm) => Promise<void>) | undefined {
  const { t } = useTranslation();
  const settings = useWakeSettings();
  const timeZone = useScheduleContext()?.timeZone;
  const repo = useRepository('wake_alarms');
  return useMemo(() => {
    if (!settings || !timeZone || !repo) return undefined;
    return async ({ label, time, weekly, day }) => {
      const draft = {
        ...defaultDraft(settings),
        label: label.slice(0, 60),
        time,
        repeatDays: [...weekly],
        onceDate: day,
      };
      await repo.create(draftToRow(draft, { now: new Date(), timeZone, name: t('wakeup.title') }));
    };
  }, [repo, settings, t, timeZone]);
}

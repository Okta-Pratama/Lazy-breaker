import { productiveDay, type DayOptions } from '@lazy-breaker/core';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import { useUndoStore } from '@/shared/undo-store';
import { useUndoableAction } from '@/shared/use-undoable';
import { applySuggestion, setSuggestionState, SUGGESTION_TABLES } from './apply';
import { changeOf, type CurrentSettings } from './changes';
import type { CoachReportView, StoredSuggestion } from './data';

/** Jawab satu saran: jalankan atau abaikan, dengan pesan yang menyebut hasilnya dan "Urungkan". */
export function useAnswer(current: CurrentSettings, options: DayOptions) {
  const { t } = useTranslation();
  const { db, session } = useData();
  const settings = useRepository('user_settings');
  const ledger = useRepository('quota_ledger');
  const reports = useRepository('coach_reports');
  const undoable = useUndoableAction();
  const show = useUndoStore((s) => s.show);

  return useCallback(
    async (
      report: CoachReportView,
      suggestion: StoredSuggestion,
      state: 'applied' | 'dismissed',
    ) => {
      if (!session || !settings || !ledger || !reports) return;
      const ctx = {
        db,
        userId: session.userId,
        settings,
        ledger,
        reports,
        today: productiveDay(new Date(), options),
      };
      const { action } = suggestion;
      const message =
        state === 'dismissed'
          ? t('coach.saved.dismissed')
          : action?.type === 'adjust_base_quota' || action?.type === 'set_goal'
            ? t(`coach.saved.${action.type}`, {
                time: formatMinutes(changeOf(action, current).minutes, t),
              })
            : action?.type === 'bonus_once'
              ? t('coach.saved.bonus_once', { time: formatMinutes(action.payload.minutes, t) })
              : t('coach.saved.tried');
      try {
        await undoable(message, SUGGESTION_TABLES, () =>
          state === 'applied'
            ? applySuggestion(ctx, report, suggestion)
            : setSuggestionState(ctx, report, suggestion, state),
        );
      } catch (error) {
        console.error('Saran gagal disimpan', error);
        show({ message: t('coach.saved.failed') });
      }
    },
    [t, db, session, settings, ledger, reports, undoable, show, current, options],
  );
}

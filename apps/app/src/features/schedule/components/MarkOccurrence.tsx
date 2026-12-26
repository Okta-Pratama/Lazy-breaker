import type { Occurrence, RowOf } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import type { CheckinStatus } from '../lib/actions';
import { useMarking } from '../lib/use-marking';

const STATUSES: readonly CheckinStatus[] = ['done', 'late', 'skipped'];

/** Menandai kejadian yang sedang dibuka: selesai, telat, atau dilewati. */
export function MarkOccurrence({
  occurrence,
  checkin,
}: {
  occurrence: Occurrence;
  checkin: RowOf<'checkins'> | undefined;
}) {
  const { t } = useTranslation();
  const { failed, status, mark, clear } = useMarking(occurrence, checkin);
  return (
    <div className="flex flex-col gap-2">
      <ChoiceGroup<CheckinStatus | ''>
        name="checkin"
        legend={t('schedule.detail.mark')}
        value={status ?? ''}
        onChange={(next) => next && mark(next)}
        options={STATUSES.map((s) => ({ value: s, labelKey: `schedule.checkin.status.${s}` }))}
      />
      {status ? (
        <Button variant="link" size="link" className="self-start" onClick={clear}>
          {t('schedule.detail.unmark')}
        </Button>
      ) : null}
      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t('schedule.checkin.failed')}
        </p>
      ) : null}
    </div>
  );
}

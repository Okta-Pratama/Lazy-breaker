import type { CoachAction } from '@lazy-breaker/core';
import { Button, Section } from '@lazy-breaker/ui';
import { Check } from 'lucide-react';
import type { TFunction } from 'i18next';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatWallClock, newScheduleLink } from '@/features/schedule';
import { formatMinutes } from '@/shared/format-minutes';
import type { BackState } from '@/shared/use-back-to';
import { changeOf, isSame, type CurrentSettings } from '../lib/changes';
import type { CoachReportView, StoredSuggestion } from '../lib/data';
import { suggestionText } from '../lib/format';

type Answer = (suggestion: StoredSuggestion, state: 'applied' | 'dismissed') => void;

/** Persis yang berubah bila diterapkan: nilai barunya dan yang berlaku sekarang. */
function changeText(
  action: CoachAction,
  settings: CurrentSettings,
  t: TFunction,
  locale: string,
): string {
  if (action.type === 'bonus_once') {
    return t('coach.change.bonus_once', { time: formatMinutes(action.payload.minutes, t) });
  }
  if (action.type === 'add_event') {
    const { title, startTime, durationMinutes } = action.payload;
    return t('coach.change.add_event', {
      title,
      clock: formatWallClock(startTime, locale),
      time: formatMinutes(durationMinutes, t),
    });
  }
  const { minutes, current } = changeOf(action, settings);
  return t(`coach.change.${action.type}${minutes === current ? '_same' : ''}`, {
    time: formatMinutes(minutes, t),
    current: formatMinutes(current, t),
  });
}

/** Saran satu laporan. Tanpa `onAnswer` (laporan lama) hanya bisa dibaca. */
export function SuggestionList({
  report,
  suggestions,
  settings,
  onAnswer,
}: {
  report: CoachReportView;
  suggestions: readonly StoredSuggestion[];
  settings: CurrentSettings;
  onAnswer?: Answer;
}) {
  const { t } = useTranslation();
  if (suggestions.length === 0) return null;
  return (
    <Section id="coach-suggestions" title={t('coach.report.suggestions')}>
      <ul className="divide-y border-y">
        {suggestions.map((suggestion) => (
          <SuggestionRow
            key={suggestion.index}
            suggestion={suggestion}
            settings={settings}
            {...(onAnswer ? { onAnswer } : {})}
            schedule={{
              back: '/coach',
              saved: `/coach?applied=${report.id}.${String(suggestion.index)}`,
            }}
          />
        ))}
      </ul>
    </Section>
  );
}

function SuggestionRow({
  suggestion,
  settings,
  onAnswer,
  schedule,
}: {
  suggestion: StoredSuggestion;
  settings: CurrentSettings;
  onAnswer?: Answer;
  /** Sarannya baru ditandai diterapkan setelah jadwalnya benar-benar disimpan. */
  schedule: BackState;
}) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const { action, state } = suggestion;
  const { title, detail } = suggestionText(suggestion, t, i18n.language);
  const open = state === null && onAnswer !== undefined;
  return (
    <li className="py-4">
      <h3 id={id} className="leading-snug font-medium">
        {title}
      </h3>
      {detail ? <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">{detail}</p> : null}
      {action && open ? (
        <p className="mt-2 text-sm">{changeText(action, settings, t, i18n.language)}</p>
      ) : null}
      {open ? (
        <div className="mt-4 flex flex-wrap gap-4">
          {action?.type === 'add_event' ? (
            <Button asChild variant="outline">
              <Link to={newScheduleLink(action.payload)} state={schedule} aria-describedby={id}>
                {t('coach.openForm')}
              </Link>
            </Button>
          ) : isSame(suggestion, settings) ? null : (
            <Button
              variant="outline"
              aria-describedby={id}
              onClick={() => onAnswer(suggestion, 'applied')}
            >
              {t(action ? 'coach.apply' : 'coach.try')}
            </Button>
          )}
          <Button
            variant="ghost"
            aria-describedby={id}
            onClick={() => onAnswer(suggestion, 'dismissed')}
          >
            {t('coach.dismiss')}
          </Button>
        </div>
      ) : (
        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          {state === 'applied' ? (
            <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
          ) : null}
          {t(
            state === null
              ? 'coach.state.unanswered'
              : state === 'dismissed'
                ? 'coach.state.dismissed'
                : action
                  ? 'coach.state.applied'
                  : 'coach.state.tried',
          )}
        </p>
      )}
    </li>
  );
}

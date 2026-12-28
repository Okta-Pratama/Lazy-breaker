import type { CardFilter } from '@lazy-breaker/core';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TeamContext } from '@/features/spaces';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { ToggleChip } from '@/shared/ToggleChip';

const DUE = ['overdue', 'today', 'week'] as const;
const PRIORITIES = [3, 2, 1] as const;

const toggle = <T,>(list: readonly T[] | undefined, value: T): T[] =>
  list?.includes(value) ? list.filter((v) => v !== value) : [...(list ?? []), value];

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-xs text-muted-foreground">{legend}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Isi tombol "Saring": siapa yang mengerjakan (di tim), tenggat, prioritas, dan label. */
export function BoardFilters({
  id,
  labels,
  team,
  filter,
  onChange,
}: {
  id: string;
  labels: string[];
  /** `null` di papan pribadi: semua tugasnya milikku. */
  team: TeamContext | null;
  filter: CardFilter;
  onChange: (filter: CardFilter) => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      id={id}
      role="group"
      aria-label={t('focus.filter.title')}
      className="flex flex-wrap gap-x-6 gap-y-4"
    >
      {team ? (
        <Group legend={t('focus.who.label')}>
          {team.members.map(({ userId, name }) => {
            const face = team.faceOf(userId);
            return (
              <ToggleChip
                key={userId}
                className="gap-2.5 pl-2"
                checked={filter.assignees?.includes(userId) ?? false}
                onChange={() =>
                  onChange({ ...filter, assignees: toggle(filter.assignees, userId) })
                }
              >
                <ProfilePhoto path={face.path} name={face.name} className="size-7 text-xs" />
                {name}
              </ToggleChip>
            );
          })}
          <ToggleChip
            checked={filter.assignees?.includes(null) ?? false}
            onChange={() => onChange({ ...filter, assignees: toggle(filter.assignees, null) })}
          >
            {t('focus.who.free')}
          </ToggleChip>
        </Group>
      ) : null}
      <Group legend={t('focus.filter.due')}>
        {DUE.map((d) => (
          <ToggleChip
            key={d}
            checked={filter.due === d}
            onChange={(on) => onChange({ ...filter, due: on ? d : undefined })}
          >
            {t(`focus.filter.${d}`)}
          </ToggleChip>
        ))}
      </Group>
      <Group legend={t('focus.filter.priority')}>
        {PRIORITIES.map((p) => (
          <ToggleChip
            key={p}
            checked={filter.priorities?.includes(p) ?? false}
            onChange={() => onChange({ ...filter, priorities: toggle(filter.priorities, p) })}
          >
            {t(`focus.card.priorities.${p}`)}
          </ToggleChip>
        ))}
      </Group>
      {labels.length > 0 ? (
        <Group legend={t('focus.filter.labels')}>
          {labels.map((l) => (
            <ToggleChip
              key={l}
              checked={filter.labels?.includes(l) ?? false}
              onChange={() => onChange({ ...filter, labels: toggle(filter.labels, l) })}
            >
              {l}
            </ToggleChip>
          ))}
        </Group>
      ) : null}
    </div>
  );
}

import { PLAN_KINDS, planProblem, type LocalNow, type PlanProblem } from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { usePlatform } from '@/app/use-platform';
import { formatWallClock } from '@/features/schedule';
import { describeEvery } from '@/features/wakeup';
import { DateRow, SelectRow, SettingRow, TextRow } from '@/shared/SettingRows';
import { ROW_DATE_CLASS, ROW_SELECT_CLASS } from '@/shared/SelectField';
import { PLAN_ICONS } from '../lib/plan-icons';
import { countPlans, finishRow, introText, planWhen } from '../lib/plan-text';
import type { EntryOf, PlanRow } from '../lib/thread';
import type { PlanStore } from '../lib/use-plans';

const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

/** Rancangan tugas, jadwal, dan alarm. Semuanya disimpan sekaligus, dan diurungkan sekaligus. */
export function PlanResult({
  entry,
  plans,
  onPatch,
}: {
  entry: EntryOf<'plans'>;
  plans: PlanStore;
  onPatch: (patch: Partial<EntryOf<'plans'>>) => void;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const [editing, setEditing] = useState<number | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const { rows } = entry;
  const now = plans.now();

  if (entry.state === 'dropped' || rows.length === 0) {
    return <p className="text-sm text-muted-foreground">{t('assistant.draft.dropped')}</p>;
  }
  if (entry.state === 'saved') {
    const [only] = rows;
    const what =
      rows.length > 1 || !only
        ? countPlans(rows, locale, t)
        : only.kind === 'alarm'
          ? t('assistant.plans.savedAlarm', {
              when: `${planWhen(only, locale, t)}, ${formatWallClock(only.time ?? '', locale)}`,
            })
          : `${only.title}, ${planWhen(only, locale, t)}`;
    const undo = async () => {
      if (!entry.undo) return;
      setState('busy');
      await entry.undo();
      setState('idle');
      onPatch({ state: 'open', undo: null });
    };
    return (
      <div className="flex items-start gap-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-sky-soft text-sky">
          <Check aria-hidden="true" className="size-4" strokeWidth={2} />
        </span>
        <p className="min-w-0 flex-1 wrap-break-word">{t('assistant.plans.saved', { what })}</p>
        <Button
          variant="link"
          size="link"
          className="text-sky"
          disabled={state === 'busy'}
          onClick={() => void undo()}
        >
          {t('undo.action')}
        </Button>
      </div>
    );
  }

  const patchRow = (key: number, patch: Partial<PlanRow>) => {
    setState('idle');
    onPatch({ rows: rows.map((row) => (row.key === key ? finishRow({ ...row, ...patch }) : row)) });
  };
  const save = async () => {
    const wrong = rows.find((row) => planProblem(row, plans.now()) !== null);
    if (wrong) {
      setEditing(wrong.key);
      return;
    }
    setState('busy');
    try {
      const undo = await plans.save(rows);
      setEditing(null);
      setState('idle');
      onPatch({ state: 'saved', undo });
    } catch (cause) {
      console.error('Rancangan gagal disimpan', cause);
      setState('failed');
    }
  };

  return (
    <div role="group" aria-label={t('assistant.plans.label')}>
      <p>{introText(rows, locale, t)}</p>
      <ul className="mt-3 divide-y border-y">
        {rows.map((row) => (
          <Row
            key={row.key}
            row={row}
            now={now}
            columns={plans.columns}
            editing={editing === row.key}
            onEdit={(on) => setEditing(on ? row.key : null)}
            onChange={(patch) => patchRow(row.key, patch)}
            onRemove={() => {
              const left = rows.filter((other) => other.key !== row.key);
              onPatch(left.length > 0 ? { rows: left } : { state: 'dropped' });
            }}
          />
        ))}
      </ul>
      {state === 'failed' ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {t('assistant.plans.failed')}
        </p>
      ) : null}
      <div className="mt-4 flex items-center gap-2.5">
        <Button className="max-sm:flex-1" disabled={state === 'busy'} onClick={() => void save()}>
          {t(rows.length > 1 ? 'assistant.plans.saveAll' : 'finance.save')}
        </Button>
        <Button variant="ghost" onClick={() => onPatch({ state: 'dropped' })}>
          {t('finance.cancel')}
        </Button>
      </div>
    </div>
  );
}

function Row({
  row,
  now,
  columns,
  editing,
  onEdit,
  onChange,
  onRemove,
}: {
  row: PlanRow;
  now: LocalNow;
  columns: PlanStore['columns'];
  editing: boolean;
  onEdit: (on: boolean) => void;
  onChange: (patch: Partial<PlanRow>) => void;
  onRemove: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { wakeAlarm } = usePlatform();
  const locale = i18n.language;
  const Icon = PLAN_ICONS[row.kind];
  const problem = planProblem(row, now);
  const alarm = row.kind === 'alarm';
  const clock = alarm && row.time ? formatWallClock(row.time, locale) : '';
  const title = alarm
    ? [clock, row.title].filter(Boolean).join(', ') || t('assistant.plans.kind.alarm')
    : row.title || t(`assistant.plans.kind.${row.kind}`);
  return (
    <li className="py-3.5">
      <div className="flex items-start gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sky-soft text-sky">
          <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="leading-snug font-medium wrap-break-word tabular-nums">{title}</p>
          {/* Tetap terlihat saat diubah: isian tanggalnya sendiri tidak menyebut harinya. */}
          <p className="mt-0.5 text-sm text-pretty text-muted-foreground tabular-nums">
            {[t(`assistant.plans.kind.${row.kind}`), planWhen(row, locale, t)]
              .filter(Boolean)
              .join(', ')}
          </p>
          {problem && !editing ? <Problem problem={problem} /> : null}
          {alarm && !editing && !wakeAlarm.isSupported() ? (
            <p className="mt-1 text-sm text-pretty text-muted-foreground">
              {t('assistant.plans.onPhone')}
            </p>
          ) : null}
        </div>
        <div className="-my-1 flex shrink-0 items-center">
          <Button
            variant="link"
            size="link"
            className="min-h-11 px-2 text-sky"
            aria-expanded={editing}
            aria-label={t(editing ? 'assistant.plans.doneRow' : 'assistant.plans.editRow', {
              title,
            })}
            onClick={() => onEdit(!editing)}
          >
            {t(editing ? 'assistant.draft.doneEditing' : 'assistant.draft.edit')}
          </Button>
          {editing ? null : (
            <Button
              variant="ghost"
              size="icon"
              className="-mr-2.5 text-muted-foreground"
              aria-label={t('assistant.plans.removeRow', { title })}
              onClick={onRemove}
            >
              <X aria-hidden="true" strokeWidth={1.75} />
            </Button>
          )}
        </div>
      </div>
      {editing ? (
        <>
          <ul className="mt-3 divide-y border-t">
            <Fields {...{ row, now, columns, onChange }} />
          </ul>
          {problem ? <Problem problem={problem} /> : null}
        </>
      ) : null}
    </li>
  );
}

function Problem({ problem }: { problem: PlanProblem }) {
  const { t } = useTranslation();
  return (
    <p role="alert" className="mt-1 text-sm font-medium text-destructive">
      {t(`assistant.plans.problem.${problem}`)}
    </p>
  );
}

/** Isian yang dipunyai jenisnya saja; sisanya tetap tersimpan kalau jenisnya diganti balik. */
function Fields({
  row,
  now,
  columns,
  onChange,
}: {
  row: PlanRow;
  now: LocalNow;
  columns: PlanStore['columns'];
  onChange: (patch: Partial<PlanRow>) => void;
}) {
  const { t, i18n } = useTranslation();
  const task = row.kind === 'task';
  const repeats = [EVERY_DAY, ...EVERY_DAY.map((day) => [day])];
  const chosen = row.weekly.join();
  // "Senin dan Rabu" dari kalimatnya tetap bisa dipilih lagi setelah diganti.
  if (chosen && !repeats.some((days) => days.join() === chosen)) repeats.unshift(row.weekly);
  return (
    <>
      <SelectRow
        label={t('assistant.plans.field.kind')}
        value={row.kind}
        onChange={(value) => {
          const kind = PLAN_KINDS.find((k) => k === value);
          if (kind) onChange({ kind });
        }}
      >
        {PLAN_KINDS.map((kind) => (
          <option key={kind} value={kind}>
            {t(`assistant.plans.kind.${kind}`)}
          </option>
        ))}
      </SelectRow>
      <TextRow
        label={t('assistant.plans.field.title')}
        value={row.title}
        maxLength={row.kind === 'alarm' ? 60 : 120}
        placeholder={t(
          row.kind === 'alarm' ? 'assistant.plans.optional' : 'assistant.draft.noNote',
        )}
        onChange={(title) => onChange({ title })}
      />
      {task ? null : (
        <SelectRow
          label={t('assistant.plans.field.repeat')}
          value={chosen}
          onChange={(value) => onChange({ weekly: value ? value.split(',').map(Number) : [] })}
        >
          <option value="">{t('assistant.plans.once')}</option>
          {repeats.map((days) => (
            <option key={days.join()} value={days.join()}>
              {describeEvery(days, i18n.language, t)}
            </option>
          ))}
        </SelectRow>
      )}
      {task && row.time === null ? null : (
        <SettingRow label={t('assistant.plans.field.time')} plain>
          {({ className, ...field }) => (
            <span className={cn('flex items-center text-muted-foreground', className)}>
              <TimeInput {...field} value={row.time} onChange={(time) => onChange({ time })} />
              {row.kind === 'event' ? (
                <>
                  <span className="pl-3">{t('assistant.plans.until')}</span>
                  <TimeInput
                    aria-label={t('assistant.plans.field.end')}
                    value={row.end}
                    onChange={(end) => onChange({ end })}
                  />
                </>
              ) : null}
            </span>
          )}
        </SettingRow>
      )}
      {row.kind === 'alarm' && row.weekly.length > 0 ? null : (
        <DateRow
          label={t(
            task
              ? 'assistant.plans.field.due'
              : row.weekly.length > 0
                ? 'assistant.plans.field.from'
                : 'assistant.plans.field.date',
          )}
          value={row.day ?? ''}
          min={now.today}
          onChange={(day) => onChange({ day: day || null })}
        />
      )}
      {task && columns.length > 1 ? (
        <SelectRow
          label={t('assistant.plans.field.column')}
          value={columns.find((c) => c.id === row.columnId)?.id ?? columns[0]?.id ?? ''}
          onChange={(columnId) => onChange({ columnId })}
        >
          {columns.map((column) => (
            <option key={column.id} value={column.id}>
              {column.title}
            </option>
          ))}
        </SelectRow>
      ) : null}
    </>
  );
}

function TimeInput({
  value,
  onChange,
  ...field
}: {
  value: string | null;
  onChange: (value: string) => void;
  id?: string;
  'aria-label'?: string;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: true | undefined;
}) {
  return (
    <input
      {...field}
      type="time"
      value={value ?? ''}
      onChange={(e) => {
        // Isian yang sedang dikosongkan tidak menghapus jamnya.
        if (/^\d{2}:\d{2}$/.test(e.target.value)) onChange(e.target.value);
      }}
      className={cn(ROW_SELECT_CLASS, ROW_DATE_CLASS)}
    />
  );
}

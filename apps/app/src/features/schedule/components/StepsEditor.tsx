import { buildChainSteps, computeChainOffsets, newId, type RowOf } from '@lazy-breaker/core';
import { Button, TextField } from '@lazy-breaker/ui';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { formatMinutes } from '@/shared/format-minutes';
import { Page } from '@/shared/Page';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { startOf, useBackState } from '@/shared/use-back-to';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoableAction } from '@/shared/use-undoable';
import { TrailPicture } from '@/shared/pictures/TrailPicture';
import { clockPlus, formatWallClock, shortClock } from '../lib/time';

interface StepDraft {
  key: string;
  title: string;
  durationMinutes: number;
}

/** Contoh untuk memulai; menitnya tinggal disesuaikan. */
const EXAMPLES = [
  ['shower', 15],
  ['breakfast', 20],
  ['leave', 30],
] as const;

const named = (step: StepDraft) => step.title.trim() !== '';
const timed = ({ durationMinutes: m }: StepDraft) => Number.isInteger(m) && m >= 1 && m <= 1440;

/** Persiapan sebelum sebuah jadwal: langkahnya dihitung mundur dari jam mulainya (03 §3.3). */
export function StepsEditor({
  anchor,
  steps,
}: {
  anchor: RowOf<'events'>;
  steps: RowOf<'events'>[];
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const date = params.get('date');
  const origin = useBackState() ?? {
    back: `/schedule/${anchor.id}${date ? `?date=${date}` : ''}`,
  };
  const repo = useRepository('events');
  const undoable = useUndoableAction();
  const [items, setItems] = useState<StepDraft[]>(() =>
    steps.map((s) => ({ key: s.id, title: s.title, durationMinutes: s.duration_minutes })),
  );
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const form = useFocusError(errors);

  const checked = errors.length > 0;
  const offsets = items.every(timed) ? computeChainOffsets(items) : [];
  const anchorClock = shortClock(anchor.start_time ?? '00:00');
  const anchorTime = formatWallClock(anchorClock, locale);

  function update(index: number, patch: Partial<StepDraft>) {
    setItems((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  function move(index: number, delta: number) {
    setItems((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      if (item) next.splice(index + delta, 0, item);
      return next;
    });
  }
  const add = (title: string, durationMinutes: number) =>
    setItems((list) => [...list, { key: newId(Date.now()), title, durationMinutes }]);

  async function save() {
    const wrong = items.filter((i) => !named(i) || !timed(i)).map((i) => i.key);
    setErrors(wrong);
    if (!repo || wrong.length > 0) return;
    setBusy(true);
    setFailed(false);
    const rows = buildChainSteps(
      anchor,
      items.map((i) => ({ title: i.title.trim(), durationMinutes: i.durationMinutes })),
      () => newId(Date.now()),
    );
    try {
      await undoable(t('schedule.steps.saved'), ['events'], async () => {
        for (const s of steps) await repo.softDelete(s.id);
        for (const { id, ...fields } of rows) {
          await repo.create(
            {
              ...fields,
              description: null,
              color: null,
              icon: null,
              all_day: false,
              until_date: null,
              location: null,
              is_active: true,
            },
            { id },
          );
        }
      });
      // Dari "Jadwal baru" pulangnya ke tempat alurnya dimulai, bukan ke daftar pilihannya.
      const fromForm = origin.back.startsWith('/schedule/new');
      void navigate(fromForm ? startOf(origin) : origin.back, {
        replace: true,
        state: fromForm ? undefined : origin.origin,
      });
    } catch (error) {
      console.error('Persiapan gagal disimpan', error);
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <Page
      picture={<TrailPicture />}
      title={t('schedule.steps.title')}
      description={t('schedule.steps.for', { title: anchor.title, time: anchorTime })}
      backTo={origin.back}
      backState={origin.origin}
    >
      <form
        ref={form}
        noValidate
        className={SAVE_FORM_CLASS}
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="flex max-w-2xl min-w-0 flex-col gap-6">
          {items.length === 0 ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">{t('schedule.steps.explain')}</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map(([key, minutes]) => (
                  <Button
                    key={key}
                    type="button"
                    variant="outline"
                    onClick={() => add(t(`schedule.steps.examples.${key}`), minutes)}
                  >
                    <Plus aria-hidden="true" strokeWidth={1.75} />
                    {t(`schedule.steps.examples.${key}`)}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <ol className="divide-y border-y">
              {items.map((item, i) => {
                const offset = offsets[i];
                const wrong = checked && errors.includes(item.key);
                return (
                  <li key={item.key} className="flex flex-col gap-2 py-4">
                    <div className="flex items-start gap-4">
                      <TextField
                        className="min-w-0 flex-1"
                        label={t('schedule.steps.name', { n: i + 1 })}
                        value={item.title}
                        maxLength={120}
                        error={wrong && !named(item) ? t('schedule.steps.nameMissing') : null}
                        onChange={(e) => update(i, { title: e.target.value })}
                      />
                      <TextField
                        className="w-20 shrink-0"
                        label={t('schedule.steps.minutes')}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={1440}
                        value={item.durationMinutes || ''}
                        error={wrong && !timed(item) ? t('schedule.steps.minutesMissing') : null}
                        onChange={(e) =>
                          update(i, { durationMinutes: Number(e.target.value) || 0 })
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 text-sm text-muted-foreground">
                        {offset === undefined
                          ? null
                          : t('schedule.steps.startsAt', {
                              time: formatWallClock(clockPlus(anchorClock, offset), locale),
                              before: formatMinutes(-offset, t),
                            })}
                      </p>
                      <div className="flex shrink-0">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={i === 0}
                          aria-label={t('schedule.steps.moveUp', { title: item.title })}
                          onClick={() => move(i, -1)}
                        >
                          <ArrowUp aria-hidden="true" strokeWidth={1.75} />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={i === items.length - 1}
                          aria-label={t('schedule.steps.moveDown', { title: item.title })}
                          onClick={() => move(i, 1)}
                        >
                          <ArrowDown aria-hidden="true" strokeWidth={1.75} />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={t('schedule.steps.remove', { title: item.title })}
                          onClick={() => setItems((list) => list.filter((_, j) => j !== i))}
                        >
                          <Trash2 aria-hidden="true" strokeWidth={1.75} />
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
              <li className="py-4 font-medium">
                {t('schedule.steps.arrive', { time: anchorTime, title: anchor.title })}
              </li>
            </ol>
          )}
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => add('', 15)}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
            {t('schedule.steps.add')}
          </Button>
        </div>

        <SaveBar>
          {failed ? (
            <p role="alert" className="w-full text-sm font-medium text-destructive">
              {t('schedule.form.saveFailed')}
            </p>
          ) : null}
          <Button
            type="button"
            size="lg"
            variant="ghost"
            onClick={() => void navigate(origin.back, { state: origin.origin })}
          >
            {t('schedule.form.cancel')}
          </Button>
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? t('schedule.form.saving') : t('schedule.form.save')}
          </Button>
        </SaveBar>
      </form>
    </Page>
  );
}

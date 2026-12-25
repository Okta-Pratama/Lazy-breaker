import { formatMinutes } from '@/shared/format-minutes';
import { useUndoable } from '@/shared/use-undoable';
import {
  buildChainSteps,
  computeChainOffsets,
  newId,
  parseClock,
  planRecurringDelete,
  planRecurringEdit,
  type EditScope,
  type EventPatch,
  type RowOf,
} from '@lazy-breaker/core';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ListRow,
  ROW_LINK_CLASS,
  Skeleton,
  TextField,
} from '@lazy-breaker/ui';
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Footprints,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Page, PAGE_CLASS } from '@/shared/Page';
import { useBackState } from '@/shared/use-back-to';
import { prefillFromParams } from '../lib/prefill';
import { useGuardSettings, useSaveEventSound, type EventSound } from '@/app/data/guard-settings';
import { useRepository } from '@/app/data/hooks';
import { DraftEditor } from '../components/DraftEditor';
import { ScopeSheet } from '../components/ScopeSheet';
import { applyDeletePlan, applyEditPlan, type ScheduleRepos } from '../lib/actions';
import {
  eventToDraft,
  newDraft,
  sleepDuration,
  type DraftKind,
  type EventFields,
} from '../lib/draft';
import { useNow, useScheduleContext, useScheduleRows } from '../lib/hooks';
import { describeRepeat } from '../lib/describe';
import { currentLocalDay, formatDay, formatWallClock, shortClock } from '../lib/time';

function useScheduleRepos(): ScheduleRepos | null {
  const events = useRepository('events');
  const exceptions = useRepository('event_exceptions');
  return useMemo(
    () => (events && exceptions ? { events, exceptions } : null),
    [events, exceptions],
  );
}

function Loading() {
  return (
    <div className={PAGE_CLASS} aria-busy="true">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  );
}

type WizardKind = DraftKind | 'chain';
const WIZARD_KINDS: Array<{ kind: WizardKind; icon: typeof Repeat }> = [
  // Yang paling sering dipakai di atas (About #154).
  { kind: 'once', icon: CalendarClock },
  { kind: 'routine', icon: CalendarDays },
  { kind: 'recurring', icon: Repeat },
  { kind: 'chain', icon: Footprints },
  { kind: 'sleep', icon: BedDouble },
];

/** Wizard singkat: "Jadwal apa?" → detail → cek bentrok → simpan (03 §3.2). */
export function NewSchedulePage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const saveSound = useSaveEventSound();
  const repos = useScheduleRepos();
  const now = useNow(60_000);
  const [params, setParams] = useSearchParams();
  const kind = WIZARD_KINDS.find((k) => k.kind === params.get('kind'))?.kind ?? null;
  const origin = useBackState();
  const home = origin?.back ?? '/schedule';
  // Formulirnya juga bisa dibuka langsung dari Hari Ini atau AI Coach. Kembali ke pilihan jenis
  // hanya bila memang datang dari sana.
  const state: unknown = useLocation().state;
  const chosen = typeof state === 'object' && state !== null && 'chosen' in state;
  const choose = (next: WizardKind) =>
    setParams({ kind: next }, { state: { ...origin, chosen: true } });

  if (!rows || !ctx) return <Loading />;
  const today = currentLocalDay(now, ctx.timeZone, ctx.dayStart);

  if (kind === null) {
    return (
      <Page title={t('schedule.wizard.chooseTitle')} backTo={home}>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {WIZARD_KINDS.map(({ kind: k, icon: Icon }) => (
            <li key={k}>
              <button
                type="button"
                onClick={() => choose(k)}
                className="flex h-full w-full items-start gap-4 rounded-lg border bg-card p-6 text-left transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-primary"
                  strokeWidth={1.75}
                />
                <span>
                  <span className="block font-medium">{t(`schedule.kinds.${k}.title`)}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {t(`schedule.kinds.${k}.description`)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-[70ch] text-sm text-muted-foreground">
          {t('schedule.wizard.prayerHint')}
        </p>
      </Page>
    );
  }

  if (kind === 'chain') {
    const anchors = rows.events.filter(
      (e) => e.is_active && e.kind !== 'step' && e.kind !== 'sleep' && !e.all_day,
    );
    return (
      <Page
        title={t('schedule.wizard.chooseAnchor')}
        backTo={chosen ? '/schedule/new' : home}
        backState={chosen ? origin : undefined}
      >
        {anchors.length === 0 ? (
          <EmptyState
            icon={Footprints}
            title={t('schedule.wizard.noAnchor')}
            description={t('schedule.wizard.noAnchorDescription')}
            action={{
              label: t('schedule.kinds.routine.title'),
              onClick: () => choose('routine'),
            }}
          />
        ) : (
          <ul className="max-w-2xl divide-y">
            {anchors.map((e) => (
              <ListRow
                key={e.id}
                lead={e.start_time ? formatWallClock(e.start_time, i18n.language) : ''}
                title={
                  <Link to={`/schedule/routine/${e.id}`} state={origin} className={ROW_LINK_CLASS}>
                    {e.title}
                  </Link>
                }
              />
            ))}
          </ul>
        )}
      </Page>
    );
  }

  const initial = newDraft(kind, today, ctx.settings.defaultReminderOffsets);
  if (kind === 'sleep' && ctx.sleepDraft) {
    initial.title = t('schedule.categories.tidur');
    initial.startTime = ctx.sleepDraft.sleepTime;
    initial.durationMinutes = sleepDuration(ctx.sleepDraft.sleepTime, ctx.sleepDraft.wakeTime);
  } else if (kind === 'sleep') {
    initial.title = t('schedule.categories.tidur');
  }
  // Isian awal dari tautan (mis. saran AI Coach); pengguna tetap memeriksa lalu menyimpan sendiri.
  Object.assign(initial, prefillFromParams(params));

  async function create(fields: EventFields, sound: EventSound) {
    if (!repos) return;
    const row = await repos.events.create(fields);
    if (sound !== 'auto') await saveSound([row.id], sound);
    void navigate(`/schedule/${row.id}?date=${row.start_date}`, { replace: true, state: origin });
  }

  return (
    <Page
      title={t(`schedule.kinds.${kind}.title`)}
      backTo={chosen ? '/schedule/new' : home}
      backState={chosen ? origin : undefined}
    >
      <DraftEditor
        initial={initial}
        rows={rows}
        ctx={ctx}
        submitLabel={t('schedule.form.save')}
        onSubmit={create}
        onCancel={() => void navigate(home)}
      />
    </Page>
  );
}

function changedFields(original: RowOf<'events'>, fields: EventFields): EventPatch {
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    const before = (original as Record<string, unknown>)[key];
    const normalized =
      key === 'start_time' && typeof before === 'string' ? shortClock(before) : before;
    if (JSON.stringify(normalized) !== JSON.stringify(value)) patch[key] = value;
  }
  return patch;
}

export function ScheduleDetailPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const rows = useScheduleRows();
  const ctx = useScheduleContext();
  const saveSound = useSaveEventSound();
  const guardSettings = useGuardSettings();
  const repos = useScheduleRepos();
  const origin = useBackState();
  const home = origin?.back ?? '/schedule';
  // Di alamatnya, supaya tombol "Ubah jadwal" di daftar bentrok bisa langsung membuka formulirnya.
  const editing = params.get('edit') === '1';
  const setEditing = (on: boolean) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (on) next.set('edit', '1');
        else next.delete('edit');
        return next;
      },
      { replace: true, state: origin },
    );
  const [pending, setPending] = useState<{
    mode: 'edit' | 'delete';
    patch?: EventPatch;
    sound?: EventSound;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [failed, setFailed] = useState(false);
  const undoable = useUndoable();

  if (!rows || !ctx) return <Loading />;
  const event = rows.events.find((e) => e.id === id);
  if (!event) {
    return (
      <Page title={t('schedule.detailTitle')} backTo={home}>
        <EmptyState icon={CalendarRange} title={t('schedule.detail.notFound')} />
      </Page>
    );
  }
  const date = params.get('date') ?? event.start_date;
  const recurring = event.rrule !== null;
  const eventSound = guardSettings?.autoSilence.events[event.id] ?? 'auto';
  const steps = rows.events.filter((e) => e.kind === 'step');
  const ownSteps = steps.filter((s) => s.anchor_event_id === event.id);
  const anchor = event.anchor_event_id
    ? rows.events.find((e) => e.id === event.anchor_event_id)
    : undefined;

  async function run(action: () => Promise<void>, after?: () => void) {
    setFailed(false);
    try {
      await action();
      after?.();
    } catch (error) {
      console.error('Perubahan jadwal gagal', error);
      setFailed(true);
    }
  }

  async function save(fields: EventFields, sound: EventSound) {
    if (!repos || !event) return;
    const patch = changedFields(event, fields);
    if (Object.keys(patch).length === 0) {
      if (sound !== eventSound) await saveSound([event.id], sound);
      setEditing(false);
      return;
    }
    if (recurring) {
      setPending({ mode: 'edit', patch, sound });
      return;
    }
    await applyEditPlan(repos, {
      updates: [{ id: event.id, patch }],
      creates: [],
      exception: null,
    });
    if (sound !== eventSound) await saveSound([event.id], sound);
    setEditing(false);
  }

  function pickScope(scope: EditScope) {
    const current = pending;
    setPending(null);
    if (!repos || !event || !current) return;
    if (current.mode === 'edit' && current.patch) {
      const plan = planRecurringEdit({
        event,
        steps: ownSteps,
        date,
        scope,
        change: current.patch,
        newId: () => newId(Date.now()),
      });
      void run(
        async () => {
          await applyEditPlan(repos, plan);
          const sound = current.sound ?? 'auto';
          // "Ini dan berikutnya" membuat jadwal baru: suaranya ikut, yang lama tidak berubah.
          const created = plan.creates.filter((c) => c.kind !== 'step').map((c) => c.id);
          if (created.length > 0) {
            if (sound !== 'auto') await saveSound(created, sound);
          } else if (sound !== eventSound) await saveSound([event.id], sound);
        },
        () => setEditing(false),
      );
    } else {
      const plan = planRecurringDelete(event, date, scope);
      void run(
        () =>
          undoable(event.title, ['events', 'event_exceptions'], () =>
            applyDeletePlan(repos, plan, steps),
          ),
        () => {
          if (plan.deleteIds.length > 0) void navigate(home, { replace: true });
        },
      );
    }
  }

  const onlyTimeChanged =
    pending?.patch !== undefined &&
    // Suara disimpan per jadwal, tidak bisa untuk satu kejadian saja.
    (pending.sound ?? 'auto') === eventSound &&
    Object.keys(pending.patch).every((k) => k === 'start_time' || k === 'duration_minutes');

  if (editing) {
    return (
      <Page
        title={t('schedule.detail.editTitle')}
        backTo={`/schedule/${event.id}?date=${date}`}
        backState={origin}
      >
        <DraftEditor
          initial={eventToDraft(event, eventSound)}
          rows={rows}
          ctx={ctx}
          replacesId={event.id}
          submitLabel={t('schedule.form.save')}
          onSubmit={save}
          onCancel={() => setEditing(false)}
        />
        <ScopeSheet
          open={pending?.mode === 'edit'}
          mode="edit"
          allowThis={onlyTimeChanged}
          onPick={pickScope}
          onClose={() => setPending(null)}
        />
        {failed ? (
          <p role="alert" className="mt-4 text-sm text-destructive">
            {t('schedule.form.saveFailed')}
          </p>
        ) : null}
      </Page>
    );
  }

  const info: Array<[string, string]> = [
    [
      t('schedule.detail.kind'),
      t(`schedule.kinds.${event.kind === 'step' ? 'step' : event.kind}.title`),
    ],
    [
      t('schedule.detail.time'),
      event.all_day
        ? t('schedule.allDay')
        : event.start_time
          ? `${formatWallClock(event.start_time, i18n.language)}, ${formatMinutes(event.duration_minutes, t)}`
          : formatMinutes(event.duration_minutes, t),
    ],
    [t('schedule.form.repeat'), describeRepeat(event, t)],
    [t('schedule.form.priority'), t(`schedule.form.priorities.${String(event.priority)}`)],
    [t('schedule.form.guard'), t(`schedule.form.guardModes.${event.guard_mode}`)],
    [t('schedule.form.sound'), t(`schedule.form.soundModes.${eventSound}`)],
    [
      t('schedule.form.reminders'),
      event.reminder_offsets.length === 0
        ? '—'
        : event.reminder_offsets
            .map((m) => t('schedule.form.reminderMinutes', { count: m }))
            .join(', '),
    ],
  ];
  if (event.location) info.push([t('schedule.detail.location'), event.location]);

  return (
    <Page
      title={event.title}
      backTo={home}
      description={t('schedule.detail.occurrenceOn', { date: formatDay(date, i18n.language) })}
    >
      <dl className="max-w-2xl divide-y border-y">
        {info.map(([k, v]) => (
          <div key={k} className="flex flex-wrap gap-x-4 gap-y-1 py-4 lg:py-3">
            <dt className="w-full shrink-0 text-muted-foreground sm:w-56">{k}</dt>
            <dd className="min-w-0 flex-[1_1_10rem] font-medium">{v}</dd>
          </div>
        ))}
      </dl>

      {anchor ? (
        <Button asChild variant="link" size="link" className="mt-4 max-w-full whitespace-normal">
          <Link to={`/schedule/routine/${anchor.id}`} state={origin}>
            {t('schedule.detail.partOf', { title: anchor.title })}
          </Link>
        </Button>
      ) : null}

      <div className="mt-6 flex flex-wrap gap-4">
        {event.kind !== 'step' ? (
          <Button size="lg" onClick={() => setEditing(true)}>
            {t('schedule.detail.edit')}
          </Button>
        ) : null}
        {event.kind !== 'step' && event.kind !== 'sleep' && !event.all_day ? (
          <Button asChild size="lg" variant="outline">
            <Link to={`/schedule/routine/${event.id}`} state={origin}>
              <Footprints aria-hidden="true" strokeWidth={1.75} />
              {ownSteps.length > 0 ? t('schedule.detail.routine') : t('schedule.detail.addRoutine')}
            </Link>
          </Button>
        ) : null}
        <Button
          size="lg"
          variant="ghost"
          className="text-destructive"
          onClick={() => (recurring ? setPending({ mode: 'delete' }) : setConfirmDelete(true))}
        >
          <Trash2 aria-hidden="true" strokeWidth={1.75} />
          {t('schedule.detail.delete')}
        </Button>
      </div>
      {failed ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {t('schedule.form.saveFailed')}
        </p>
      ) : null}

      <ScopeSheet
        open={pending?.mode === 'delete'}
        mode="delete"
        allowThis
        onPick={pickScope}
        onClose={() => setPending(null)}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={t('schedule.detail.deleteTitle', { title: event.title })}
        description={t('schedule.detail.deleteDescription')}
        confirmLabel={t('schedule.detail.delete')}
        cancelLabel={t('schedule.form.cancel')}
        destructive
        onConfirm={() => {
          setConfirmDelete(false);
          if (repos) {
            void run(
              () =>
                undoable(event.title, ['events', 'event_exceptions'], () =>
                  applyDeletePlan(repos, planRecurringDelete(event, date, 'all'), steps),
                ),
              () => {
                void navigate(home, { replace: true });
              },
            );
          }
        }}
      />
    </Page>
  );
}

interface StepDraft {
  key: string;
  title: string;
  durationMinutes: number;
}

function clockPlus(clock: string, minutes: number): string {
  const total = (((parseClock(clock) + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Editor Rangkaian Rutinitas: langkah dihitung mundur dari jadwal utama (03 §3.3). */
export function RoutinePage() {
  const { anchorId } = useParams<{ anchorId: string }>();
  const rows = useScheduleRows();
  const anchor = rows?.events.find((e) => e.id === anchorId);
  const { t } = useTranslation();
  if (!rows) return <Loading />;
  if (!anchor || anchor.kind === 'step') {
    return (
      <Page title={t('schedule.routineTitle')} backTo="/schedule">
        <EmptyState icon={Footprints} title={t('schedule.detail.notFound')} />
      </Page>
    );
  }
  const steps = rows.events
    .filter((e) => e.kind === 'step' && e.anchor_event_id === anchor.id)
    .sort((a, b) => (a.chain_order ?? 0) - (b.chain_order ?? 0));
  // key: editor dibuat ulang saat baris langkah tersimpan berubah (mis. dari perangkat lain).
  return <RoutineEditor key={steps.map((s) => s.id).join()} anchor={anchor} steps={steps} />;
}

function RoutineEditor({ anchor, steps }: { anchor: RowOf<'events'>; steps: RowOf<'events'>[] }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const origin = useBackState();
  const repo = useRepository('events');
  const [items, setItems] = useState<StepDraft[]>(() =>
    steps.map((s) => ({ key: s.id, title: s.title, durationMinutes: s.duration_minutes })),
  );
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  const validItems = items.every(
    (i) => i.title.trim().length > 0 && i.durationMinutes >= 1 && i.durationMinutes <= 1440,
  );
  const offsets = validItems ? computeChainOffsets(items) : [];
  const anchorClock = anchor.start_time ? shortClock(anchor.start_time) : '00:00';
  const anchorTime = formatWallClock(anchorClock, i18n.language);

  function update(index: number, patch: Partial<StepDraft>) {
    setSaved(false);
    setItems((list) => list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  function move(index: number, delta: number) {
    setSaved(false);
    setItems((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      if (item) next.splice(index + delta, 0, item);
      return next;
    });
  }

  async function save() {
    if (!repo || !validItems) return;
    setBusy(true);
    setFailed(false);
    try {
      for (const s of steps) await repo.softDelete(s.id);
      const rows = buildChainSteps(
        anchor,
        items.map((i) => ({ title: i.title.trim(), durationMinutes: i.durationMinutes })),
        () => newId(Date.now()),
      );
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
      setSaved(true);
    } catch (error) {
      console.error('Rangkaian gagal disimpan', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Page
      title={t('schedule.routineTitle')}
      backTo={`/schedule/${anchor.id}`}
      backState={origin}
      description={t('schedule.routine.anchor', { title: anchor.title, time: anchorTime })}
    >
      <ol className="max-w-2xl divide-y border-y empty:hidden">
        {items.map((item, i) => (
          <li key={item.key} className="flex flex-col gap-2 py-6">
            <div className="flex flex-wrap items-end gap-4">
              <TextField
                className="min-w-40 flex-1"
                label={t('schedule.routine.stepTitle', { n: i + 1 })}
                value={item.title}
                maxLength={120}
                onChange={(e) => update(i, { title: e.target.value })}
              />
              <TextField
                className="w-24"
                label={t('schedule.routine.minutes')}
                type="number"
                min={1}
                max={1440}
                value={item.durationMinutes}
                onChange={(e) => update(i, { durationMinutes: Number(e.target.value) || 0 })}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                {offsets[i] !== undefined
                  ? t('schedule.routine.startsAt', {
                      time: formatWallClock(clockPlus(anchorClock, offsets[i]), i18n.language),
                      offset: offsets[i],
                    })
                  : '—'}
              </p>
              <div className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={i === 0}
                  aria-label={t('schedule.routine.moveUp', { title: item.title })}
                  onClick={() => move(i, -1)}
                >
                  <ArrowUp aria-hidden="true" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  disabled={i === items.length - 1}
                  aria-label={t('schedule.routine.moveDown', { title: item.title })}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown aria-hidden="true" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={t('schedule.routine.remove', { title: item.title })}
                  onClick={() => {
                    setSaved(false);
                    setItems((list) => list.filter((_, j) => j !== i));
                  }}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-6 font-medium">
        {t('schedule.routine.arrive', { time: anchorTime, title: anchor.title })}
      </p>
      <Button
        variant="outline"
        className="mt-4"
        onClick={() => {
          setSaved(false);
          setItems((list) => [
            ...list,
            {
              key: `new-${String(list.length)}-${String(Math.random())}`,
              title: '',
              durationMinutes: 15,
            },
          ]);
        }}
      >
        <Plus aria-hidden="true" />
        {t('schedule.routine.add')}
      </Button>
      <label className="mt-6 flex min-h-11 items-center gap-4 text-sm text-muted-foreground">
        <input type="checkbox" className="size-5" disabled />
        <span>
          {t('schedule.routine.alarm')}{' '}
          <span className="block text-sm">{t('schedule.routine.alarmLater')}</span>
        </span>
      </label>
      {!validItems ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {t('schedule.routine.invalid')}
        </p>
      ) : null}
      {failed ? (
        <p role="alert" className="mt-4 text-sm text-destructive">
          {t('schedule.form.saveFailed')}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="mt-4 text-sm font-medium">
          {t('schedule.routine.saved')}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-4">
        <Button size="lg" disabled={busy || !validItems} onClick={() => void save()}>
          {busy ? t('schedule.form.saving') : t('schedule.routine.save')}
        </Button>
        <Button
          size="lg"
          variant="ghost"
          onClick={() => void navigate(`/schedule/${anchor.id}`, { state: origin })}
        >
          {t('schedule.form.cancel')}
        </Button>
      </div>
    </Page>
  );
}

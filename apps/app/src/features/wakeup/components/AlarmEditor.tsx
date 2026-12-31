import { activeMute, type RowOf, type WakeupSettings } from '@lazy-breaker/core';
import { Button, cn, ConfirmDialog } from '@lazy-breaker/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { AskBeforeLeaving } from '@/shared/AskBeforeLeaving';
import { SAVE_FORM_CLASS, SaveBar } from '@/shared/SaveBar';
import { useFocusError } from '@/shared/use-focus-error';
import { useUndoable, useUndoableAction } from '@/shared/use-undoable';
import {
  draftToRow,
  eventName,
  validateDraft,
  type AlarmDraft,
  type AlarmRow,
  type DraftError,
} from '../lib/alarm-draft';
import { notifyWakeChanged } from '../lib/events';
import { ringText } from '../lib/format';
import type { Alarms } from '../lib/hooks';
import { AlarmForm } from './AlarmForm';

/** Isian alarm beserta tombol simpan dan hapusnya. */
export function AlarmEditor({
  initial: first,
  existing,
  alarms,
  settings,
  events,
  now,
  home,
  homeState,
}: {
  initial: AlarmDraft;
  existing: AlarmRow | undefined;
  alarms: Alarms;
  settings: WakeupSettings;
  events: readonly RowOf<'events'>[];
  now: Date;
  home: string;
  homeState: unknown;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const repo = useRepository('wake_alarms');
  const undoable = useUndoableAction();
  const undoableDelete = useUndoable();
  // Dibaca sekali: pembaruan sinkron tidak boleh menimpa yang sedang diketik.
  const [initial] = useState(first);
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<DraftError[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const form = useFocusError(errors);

  const { timeZone } = alarms;
  const event = events.find((e) => e.id === draft.linkedEventId);
  const autoName =
    draft.timeMode === 'linked_prayer'
      ? t(`schedule.prayers.${draft.linkedPrayer}`)
      : draft.timeMode === 'linked_event' && event
        ? eventName(event)
        : t('wakeup.title');
  const name = draft.label.trim() || autoName;
  const ring = { now, timeZone, locale: i18n.language, t };

  /** Kapan alarm ini berbunyi bila disimpan sekarang. */
  const ringOf = (at: Date) =>
    alarms.ringOf({
      id: existing?.id ?? 'new',
      user_id: '',
      created_at: '',
      updated_at: '',
      deleted_at: null,
      ...draftToRow(draft, { now: at, timeZone, name }),
    });
  const noEvents = draft.timeMode === 'linked_event' && events.length === 0;
  const at = validateDraft(draft).length === 0 ? ringOf(now) : null;
  const mute = activeMute(settings.alarmMute, now);
  const status = () => {
    if (noEvents) return t('wakeup.form.needsEvent');
    if (draft.timeMode === 'linked_prayer' && !alarms.hasLocation) {
      return t('wakeup.form.cityFirst');
    }
    if (!at) return event ? t('wakeup.form.neverRings') : null;
    if (mute && (!mute.until || new Date(mute.until) > at)) return t('wakeup.form.muted');
    const when = ringText(at, ring);
    const off = existing && !alarms.items.some((i) => i.id === existing.id && i.on);
    return t(off ? 'wakeup.form.ringsWhenSaved' : 'wakeup.form.ringsAt', { when });
  };
  const text = status();
  // Baru pindah ke "Ikut jadwal" tanpa punya jadwal: belum ada yang hilang bila pergi menambahnya.
  const timeMode = noEvents ? initial.timeMode : draft.timeMode;
  const changed = JSON.stringify({ ...draft, timeMode }) !== JSON.stringify(initial);

  const leave = () => void navigate(home, { state: homeState, replace: true });

  const save = async () => {
    const found = validateDraft(draft);
    setErrors(found);
    if (found.length > 0 || !repo) return;
    setLeaving(true);
    const saved = new Date();
    const row = draftToRow(draft, { now: saved, timeZone, name });
    const next = ringOf(saved);
    try {
      await undoable(
        next
          ? t('wakeup.rings', { name, when: ringText(next, { ...ring, now: saved }) })
          : t('wakeup.saved', { name }),
        ['wake_alarms'],
        async () => {
          if (existing) await repo.update(existing.id, { ...row, device_id: existing.device_id });
          else await repo.create(row);
          notifyWakeChanged();
        },
      );
      leave();
    } catch (error) {
      setLeaving(false);
      throw error;
    }
  };

  const remove = async () => {
    setRemoving(false);
    if (!existing || !repo) return;
    setLeaving(true);
    await undoableDelete(existing.label, ['wake_alarms'], async () => {
      await repo.softDelete(existing.id);
      notifyWakeChanged();
    });
    leave();
  };

  return (
    <>
      <form
        ref={form}
        className={SAVE_FORM_CLASS}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <AlarmForm
          draft={draft}
          autoName={autoName}
          errors={errors}
          events={events}
          status={
            text ? (
              <p
                role="status"
                className={cn(
                  'text-sm text-muted-foreground',
                  draft.timeMode === 'fixed' ? 'text-center' : 'mt-4',
                  noEvents && errors.length > 0 && 'text-destructive',
                )}
              >
                {text}
              </p>
            ) : null
          }
          onChange={(patch) => {
            setDraft((d) => ({ ...d, ...patch }));
            if (errors.length > 0) setErrors([]);
          }}
        />
        <SaveBar>
          {existing ? (
            <Button
              type="button"
              size="lg"
              variant="ghost"
              className="px-4 text-destructive"
              onClick={() => setRemoving(true)}
            >
              <Trash2 aria-hidden="true" strokeWidth={1.75} />
              {t('wakeup.form.delete')}
            </Button>
          ) : null}
          <Button type="submit" size="lg" className="lg:flex-1" disabled={leaving}>
            {t('wakeup.form.save')}
          </Button>
        </SaveBar>
      </form>
      <AskBeforeLeaving when={!leaving && changed} hint={t('wakeup.form.leaveHint')} />
      {existing ? (
        <ConfirmDialog
          open={removing}
          onOpenChange={setRemoving}
          title={t('wakeup.form.deleteTitle', { label: existing.label })}
          description={t('wakeup.form.deleteDescription')}
          confirmLabel={t('wakeup.form.delete')}
          cancelLabel={t('wakeup.form.cancel')}
          destructive
          onConfirm={() => void remove()}
        />
      ) : null}
    </>
  );
}

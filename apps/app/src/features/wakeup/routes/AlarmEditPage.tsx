import { Button, ConfirmDialog, Skeleton } from '@lazy-breaker/ui';
import { Camera } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useScheduleContext, useScheduleRows } from '@/features/schedule';
import { Page } from '@/shared/Page';
import { useBackState } from '@/shared/use-back-to';
import { AlarmForm } from '../components/AlarmForm';
import {
  CAMERA_CHALLENGES,
  defaultDraft,
  draftFromLink,
  draftFromRow,
  draftToRow,
  validateDraft,
  type AlarmDraft,
  type DraftError,
} from '../lib/alarm-draft';
import { useWakeAlarms, useWakeSettings } from '../lib/hooks';
import { notifyWakeChanged } from '../lib/events';

/** Buat (`/wakeup/new`) atau ubah (`/wakeup/:id`) alarm. */
export function Component() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const origin = useBackState();
  // Bisa dibuka dari halaman sebuah jadwal; pulangnya ke sana lagi.
  const home = origin?.back ?? '/guard';
  const leave = () => void navigate(home, { state: origin?.origin });
  const platform = usePlatform();
  const native = platform.wakeAlarm.isSupported();
  const alarms = useWakeAlarms();
  const settings = useWakeSettings();
  const scheduleRows = useScheduleRows();
  const ctx = useScheduleContext();
  const repo = useRepository('wake_alarms');
  const existing = id ? alarms?.find((a) => a.id === id) : undefined;
  const [draft, setDraft] = useState<AlarmDraft | null>(null);
  const [errors, setErrors] = useState<DraftError[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [cameraGranted, setCameraGranted] = useState<boolean | null>(null);

  // Isi awal sekali setelah data siap; ketikan pengguna tidak ditimpa pembaruan sinkron.
  const initial = useMemo(() => {
    if (!settings || !alarms || !scheduleRows) return null;
    if (!id) return draftFromLink(params, defaultDraft(settings), scheduleRows.events);
    return existing ? draftFromRow(existing, settings) : null;
  }, [settings, alarms, id, existing, params, scheduleRows]);
  const current = draft ?? initial;

  useEffect(() => {
    if (!native) return;
    void platform.wakeAlarm
      .getPermissionStatus()
      .then((p) => setCameraGranted(p.camera))
      .catch(() => setCameraGranted(null));
  }, [native, platform]);

  const events = useMemo(
    () =>
      (scheduleRows?.events ?? [])
        .filter((e) => !e.all_day && e.is_active)
        .sort((a, b) => a.title.localeCompare(b.title)),
    [scheduleRows],
  );

  const title = id ? t('wakeup.form.editTitle') : t('wakeup.form.newTitle');
  if (!current || !ctx || !repo) {
    const missing = id && alarms && settings && !existing;
    return (
      <Page title={title} backTo={home} backState={origin?.origin}>
        {missing ? (
          <p className="text-sm text-muted-foreground">{t('wakeup.form.notFound')}</p>
        ) : (
          <Skeleton className="h-96 w-full max-w-2xl" />
        )}
      </Page>
    );
  }

  const change = (patch: Partial<AlarmDraft>) => {
    setDraft({ ...current, ...patch });
    if (errors.length > 0) setErrors([]);
  };

  const save = async () => {
    const found = validateDraft(current);
    setErrors(found);
    if (found.length > 0) return;
    const row = draftToRow(current, {
      now: new Date(),
      timeZone: ctx.timeZone,
      isEnabled: existing?.is_enabled ?? true,
    });
    if (existing) {
      // Menyimpan perubahan menyalakan lagi alarm yang mati karena jadwalnya hilang.
      await repo.update(existing.id, { ...row, is_enabled: true, device_id: existing.device_id });
    } else {
      await repo.create(row);
    }
    notifyWakeChanged();
    leave();
  };

  const remove = async () => {
    if (!existing) return;
    await repo.softDelete(existing.id);
    notifyWakeChanged();
    leave();
  };

  const wantsCamera = current.challenges.some((c) => CAMERA_CHALLENGES.has(c));

  return (
    <Page title={title} backTo={home} backState={origin?.origin}>
      <form
        className="flex max-w-2xl flex-col gap-6"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {!native ? (
          <p className="rounded-lg bg-secondary p-3 text-sm">{t('wakeup.form.syncNote')}</p>
        ) : null}
        <AlarmForm draft={current} onChange={change} errors={errors} events={events} />
        {native && wantsCamera && cameraGranted === false ? (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4 text-sm">
            <Camera aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
            <p className="min-w-0 flex-1">{t('wakeup.form.cameraNeeded')}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                void platform.wakeAlarm
                  .openPermissionSettings('camera')
                  .then(() => platform.wakeAlarm.getPermissionStatus())
                  .then((p) => setCameraGranted(p.camera))
                  .catch(() => undefined);
              }}
            >
              {t('wakeup.form.grantCamera')}
            </Button>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit">{t('wakeup.form.save')}</Button>
          <Button asChild variant="ghost">
            <Link to={home} state={origin?.origin}>
              {t('wakeup.form.cancel')}
            </Link>
          </Button>
          {existing ? (
            <Button
              type="button"
              variant="ghost"
              className="ml-auto text-destructive"
              onClick={() => setConfirmDelete(true)}
            >
              {t('wakeup.form.delete')}
            </Button>
          ) : null}
        </div>
      </form>
      {existing ? (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={t('wakeup.form.deleteTitle', { label: existing.label })}
          description={t('wakeup.form.deleteDescription')}
          confirmLabel={t('wakeup.form.delete')}
          cancelLabel={t('wakeup.form.cancel')}
          destructive
          onConfirm={() => void remove()}
        />
      ) : null}
    </Page>
  );
}

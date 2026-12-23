import type { RowOf } from '@lazy-breaker/core';
import {
  Button,
  cn,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  TextField,
} from '@lazy-breaker/ui';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { StartOptions } from '../lib/use-timer';
import type { StartRequest } from '../lib/timer-store';
import { ActivityIcon } from './ActivityIcon';

/** Pilih jenis aktivitas (+ pomodoro) sebelum sesi dimulai. */
export function StartSheet(props: {
  open: boolean;
  request: StartRequest | null;
  types: RowOf<'activity_types'>[];
  card: RowOf<'cards'> | undefined;
  pomodoro: { focus: number; shortBreak: number; longBreak: number; every: number } | null;
  onClose: () => void;
  onStart: (options: StartOptions) => Promise<void>;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <SheetContent className="mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto">
        <SheetTitle>{t('focus.timer.startTitle')}</SheetTitle>
        <SheetDescription>
          {props.card
            ? t('focus.timer.forCard', { title: props.card.title })
            : t('focus.timer.free')}
        </SheetDescription>
        {props.open ? <StartForm key={props.request?.cardId ?? 'free'} {...props} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function StartForm({ request, types, card, pomodoro, onStart }: Parameters<typeof StartSheet>[0]) {
  const { t } = useTranslation();
  const productive = types.filter((x) => x.is_productive);
  const initial =
    request?.activityTypeId ?? card?.activity_type_id ?? productive[0]?.id ?? types[0]?.id ?? '';
  const [typeId, setTypeId] = useState(initial);
  const [usePomodoro, setUsePomodoro] = useState(false);
  const [note, setNote] = useState(request?.note ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="flex flex-col gap-4 py-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!typeId) return;
        setBusy(true);
        void onStart({
          activityTypeId: typeId,
          cardId: request?.cardId ?? null,
          spaceId: request?.spaceId ?? card?.space_id ?? null,
          pomodoro: usePomodoro,
          note,
        }).finally(() => setBusy(false));
      }}
    >
      {card ? null : (
        <TextField
          label={t('focus.log.whatLabel')}
          placeholder={t('focus.log.whatPlaceholder')}
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
        />
      )}
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t('focus.timer.type')}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {types.map((type) => (
            <label
              key={type.id}
              className={cn(
                'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                typeId === type.id
                  ? 'border-primary bg-accent text-accent-foreground'
                  : 'hover:bg-secondary',
              )}
            >
              <input
                type="radio"
                name="start-type"
                value={type.id}
                checked={typeId === type.id}
                onChange={() => setTypeId(type.id)}
                className="sr-only"
              />
              {/* Terpilih = ikon ikut warna teks: warna jenis tidak terbaca di atas charcoal. */}
              <ActivityIcon icon={type.icon} color={typeId === type.id ? null : type.color} />
              <span className="truncate">{type.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {pomodoro ? (
        <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-5"
            checked={usePomodoro}
            onChange={(e) => setUsePomodoro(e.target.checked)}
          />
          <span>
            <span className="font-medium">
              {t('focus.timer.pomodoro', { focus: pomodoro.focus, short: pomodoro.shortBreak })}
            </span>
            <span className="block text-xs text-muted-foreground">
              {t('focus.timer.pomodoroHint', { long: pomodoro.longBreak, every: pomodoro.every })}
            </span>
          </span>
        </label>
      ) : null}
      <Button type="submit" disabled={!typeId || busy}>
        {t('focus.timer.go')}
      </Button>
    </form>
  );
}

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
import { BreakSwitch } from './BreakSwitch';

interface StartSheetProps {
  open: boolean;
  request: StartRequest | null;
  types: RowOf<'activity_types'>[];
  card: RowOf<'cards'> | undefined;
  onClose: () => void;
  onStart: (options: Omit<StartOptions, 'pomodoro'>) => Promise<void>;
}

/** Mulai dari halaman lain: tulis yang dikerjakan dan pilih jenisnya sebelum timernya jalan. */
export function StartSheet(props: StartSheetProps) {
  const { t } = useTranslation();
  return (
    <Sheet open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <SheetContent>
        <SheetTitle>{t('focus.timer.startTitle')}</SheetTitle>
        <SheetDescription className={props.card ? undefined : 'sr-only'}>
          {props.card
            ? t('focus.timer.forCard', { title: props.card.title })
            : t('focus.log.whatLabel')}
        </SheetDescription>
        {props.open ? <StartForm key={props.request?.cardId ?? 'free'} {...props} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function StartForm({ request, types, card, onStart }: StartSheetProps) {
  const { t } = useTranslation();
  const productive = types.filter((x) => x.is_productive);
  const initial =
    request?.activityTypeId ?? card?.activity_type_id ?? productive[0]?.id ?? types[0]?.id ?? '';
  const [typeId, setTypeId] = useState(initial);
  const [note, setNote] = useState(request?.note ?? '');
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (!typeId) return;
        setBusy(true);
        void onStart({
          activityTypeId: typeId,
          cardId: request?.cardId ?? null,
          spaceId: request?.spaceId ?? card?.space_id ?? null,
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
                'flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-input px-4 text-sm transition-colors duration-200 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                typeId === type.id
                  ? 'border-primary bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-secondary',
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
              <ActivityIcon icon={type.icon} className="size-4 shrink-0" />
              <span className="min-w-0 text-foreground wrap-break-word">{type.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <BreakSwitch />
      <Button type="submit" size="lg" disabled={!typeId || busy}>
        {t('focus.timer.go')}
      </Button>
    </form>
  );
}

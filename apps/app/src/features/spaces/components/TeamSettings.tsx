import {
  clampIdleMinutes,
  defaultSpaceColor,
  MAX_IDLE_MINUTES,
  MIN_IDLE_MINUTES,
  normalizeSpaceName,
} from '@lazy-breaker/core';
import { Button, Section, TextField } from '@lazy-breaker/ui';
import { useState, type SyntheticEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { useRepository } from '@/app/data/hooks';
import { SheetActions } from '@/shared/SheetActions';
import { useUndoStore } from '@/shared/undo-store';
import { SpaceFields } from './CreateSpaceSheet';
import { spaceErrorMessage } from '../lib/errors';
import type { MySpace } from '../lib/hooks';

export function Failure({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="mt-3 text-sm font-medium text-destructive">
      {text}
    </p>
  ) : null;
}

/** Nama, warna, dan pengingat timer tim. */
export function TeamSettings({ mine: { space } }: { mine: MySpace }) {
  const { t } = useTranslation();
  const { engine } = useData();
  const repo = useRepository('spaces');
  const show = useUndoStore((s) => s.show);
  const [name, setName] = useState(space.name);
  const current = space.color ?? defaultSpaceColor(space.id);
  const [color, setColor] = useState(current);
  const [idle, setIdle] = useState(String(clampIdleMinutes(space.settings.idleMinutes)));
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idleMinutes = Number(idle);
  const idleValid =
    Number.isInteger(idleMinutes) &&
    idleMinutes >= MIN_IDLE_MINUTES &&
    idleMinutes <= MAX_IDLE_MINUTES;
  const limits = { min: MIN_IDLE_MINUTES, max: MAX_IDLE_MINUTES };

  const save = async (e: SyntheticEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    const valid = normalizeSpaceName(name);
    if (!repo || !valid || !idleValid) return;
    try {
      await repo.update(space.id, {
        name: valid,
        color,
        settings: { ...space.settings, idleMinutes },
      });
      void engine.syncNow();
      show({ message: t('spaces.detail.saved') });
    } catch (err) {
      setError(spaceErrorMessage(t, err));
    }
  };

  return (
    <Section id="settings-title" title={t('spaces.detail.settings')}>
      <form noValidate onSubmit={(e) => void save(e)} className="mt-2 flex flex-col gap-6">
        <SpaceFields
          name={name}
          color={color}
          current={current}
          nameMissing={tried && !normalizeSpaceName(name)}
          onName={setName}
          onColor={setColor}
        />
        <TextField
          type="number"
          inputMode="numeric"
          inputClassName="max-w-24"
          label={t('spaces.detail.idleMinutes')}
          hint={t('spaces.detail.idleMinutesHint', limits)}
          min={limits.min}
          max={limits.max}
          value={idle}
          error={tried && !idleValid ? t('spaces.detail.idleMinutesInvalid', limits) : null}
          onChange={(e) => setIdle(e.target.value)}
        />
        <Failure text={error} />
        <SheetActions>
          <Button type="submit">{t('spaces.detail.save')}</Button>
        </SheetActions>
      </form>
    </Section>
  );
}

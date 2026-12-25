import {
  LINK_BACK,
  LINK_MOVES,
  type LinkMove,
  type PrototypeFrame,
  type PrototypeLink,
  type PrototypeReading,
} from '@lazy-breaker/core';
import { Button, cn } from '@lazy-breaker/ui';
import { Play } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export interface PrototypePanelProps {
  reading: PrototypeReading;
  onLink: (patch: Partial<PrototypeLink> | null) => void;
  onStart: (frameId: string) => void;
  onPlay: () => void;
}

/** Isi tab Prototipe (06 §4.9): sambungan benda terpilih, halaman pertama, dan tombol coba. */
export function PrototypePanel({
  reading,
  tall = false,
  onLink,
  onStart,
  onPlay,
}: PrototypePanelProps & { tall?: boolean }) {
  const { t } = useTranslation();
  const { frames, start, source } = reading;
  const nameOf = (frame: PrototypeFrame) =>
    frame.name || t('workspace.prototype.unnamed', { number: frames.indexOf(frame) + 1 });
  if (frames.length === 0)
    return <p className="text-sm text-muted-foreground">{t('workspace.prototype.noFrames')}</p>;

  const link = source?.link ?? null;
  const targets = frames.filter((f) => f.id !== source?.frame);
  const [firstTarget] = targets;
  const action = !link ? 'none' : link.to === LINK_BACK ? 'back' : 'open';
  return (
    <div className="flex flex-col gap-4">
      {source ? (
        <>
          <Select
            tall={tall}
            label={t('workspace.prototype.onTap')}
            value={action}
            onChange={(next) => {
              if (next === 'none') onLink(null);
              else if (next === 'back') onLink({ to: LINK_BACK });
              else if (firstTarget) onLink({ to: firstTarget.id });
            }}
          >
            <option value="none">{t('workspace.prototype.actions.none')}</option>
            {firstTarget || action === 'open' ? (
              <option value="open">{t('workspace.prototype.actions.open')}</option>
            ) : null}
            <option value="back">{t('workspace.prototype.actions.back')}</option>
          </Select>
          {link && action === 'open' ? (
            <>
              <Select
                tall={tall}
                label={t('workspace.prototype.target')}
                value={source.broken ? '' : link.to}
                onChange={(to) => onLink({ to })}
              >
                {source.broken ? (
                  <option value="" disabled>
                    {t('workspace.prototype.missing')}
                  </option>
                ) : null}
                {targets.map((frame) => (
                  <option key={frame.id} value={frame.id}>
                    {nameOf(frame)}
                  </option>
                ))}
              </Select>
              <Select
                tall={tall}
                label={t('workspace.prototype.move')}
                value={link.move}
                onChange={(move) => onLink({ move: move as LinkMove })}
              >
                {LINK_MOVES.map((move) => (
                  <option key={move} value={move}>
                    {t(`workspace.prototype.moves.${move}`)}
                  </option>
                ))}
              </Select>
            </>
          ) : null}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{t('workspace.prototype.pick')}</p>
      )}
      <div className="flex flex-col gap-4 border-t pt-4">
        <Select
          tall={tall}
          label={t('workspace.prototype.start')}
          value={start ?? ''}
          onChange={onStart}
        >
          {frames.map((frame) => (
            <option key={frame.id} value={frame.id}>
              {nameOf(frame)}
            </option>
          ))}
        </Select>
        <Button className={tall ? undefined : 'min-h-10 py-1'} onClick={onPlay}>
          <Play aria-hidden="true" strokeWidth={1.75} />
          {t('workspace.prototype.play')}
        </Button>
        {frames.length > 1 ? (
          <p className="text-sm text-muted-foreground">{t('workspace.prototype.hint')}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{t('workspace.prototype.oneFrame')}</p>
        )}
      </div>
    </div>
  );
}

function Select({
  label,
  value,
  tall,
  onChange,
  children,
}: {
  label: string;
  value: string;
  tall: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'w-full min-w-0 truncate rounded-md border border-input bg-card px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring',
          tall ? 'h-11' : 'h-9',
        )}
      >
        {children}
      </select>
    </div>
  );
}

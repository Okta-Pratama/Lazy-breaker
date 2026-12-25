import { LAYER_NAME_MAX, type Layer, type LayerPlace } from '@lazy-breaker/core';
import { Button, Separator, Sheet, SheetContent, SheetTitle, TextField } from '@lazy-breaker/ui';
import {
  BringToFront,
  Eye,
  EyeOff,
  FolderInput,
  Frame,
  Lock,
  LockOpen,
  PenLine,
  SendToBack,
  SquareArrowOutUpRight,
  Trash,
  type LucideIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { LayerEdits } from './LayersPanel';

interface Props {
  frames: Layer[];
  label: (layer: Layer) => string;
  edits: LayerEdits;
  onClose: () => void;
}

/** Aksi satu lapisan di HP: ikon kecil di tiap baris sulit ditekan dengan jari. */
export function LayerActions({ place, ...props }: Props & { place: LayerPlace | null }) {
  return (
    <Sheet open={place !== null} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      {place ? (
        <SheetContent aria-describedby={undefined} className="gap-4">
          <Actions key={place.layer.id} place={place} {...props} />
        </SheetContent>
      ) : null}
    </Sheet>
  );
}

function Actions({ place, frames, label, edits, onClose }: Props & { place: LayerPlace }) {
  const { t } = useTranslation();
  const [view, setView] = useState<'actions' | 'rename' | 'frames'>('actions');
  const { layer, parent, siblings, index } = place;
  const [name, setName] = useState(layer.name || label(layer));
  const run = (action: () => void) => () => {
    action();
    onClose();
  };
  const item = (Icon: LucideIcon, text: string, onClick: () => void, destructive = false) => (
    <button
      key={text}
      type="button"
      onClick={onClick}
      className={`flex min-h-12 w-full items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring ${destructive ? 'text-destructive' : ''}`}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={`size-5 shrink-0 ${destructive ? '' : 'text-muted-foreground'}`}
      />
      <span className="min-w-0 truncate">{text}</span>
    </button>
  );

  if (view === 'rename') {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (name !== label(layer)) edits.rename(layer.id, name);
          onClose();
        }}
      >
        <SheetTitle>{t('workspace.layers.rename')}</SheetTitle>
        <TextField
          autoFocus
          label={t('workspace.layers.name')}
          value={name}
          maxLength={LAYER_NAME_MAX}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit">{t('workspace.layers.save')}</Button>
      </form>
    );
  }

  if (view === 'frames') {
    return (
      <>
        <SheetTitle>{t('workspace.layers.moveTo')}</SheetTitle>
        <div>
          {frames
            .filter((f) => f.id !== parent?.id)
            .map((f) => (
              <div key={f.id}>
                {item(
                  Frame,
                  label(f),
                  run(() =>
                    edits.move(layer.id, { parent: f.id, above: f.children[0]?.id ?? null }),
                  ),
                )}
              </div>
            ))}
          {parent
            ? item(
                SquareArrowOutUpRight,
                t('workspace.layers.outside'),
                run(() => edits.move(layer.id, { parent: null, above: parent.id })),
              )
            : null}
        </div>
      </>
    );
  }

  const parentId = parent?.id ?? null;
  const canChangeFrame =
    layer.kind !== 'frame' && parent?.kind !== 'group' && (parent !== null || frames.length > 0);
  return (
    <>
      <SheetTitle className="truncate">{label(layer)}</SheetTitle>
      <div>
        {item(PenLine, t('workspace.layers.rename'), () => setView('rename'))}
        {index > 0
          ? item(
              BringToFront,
              t('workspace.layers.toFront'),
              run(() => edits.move(layer.id, { parent: parentId, above: siblings[0]?.id ?? null })),
            )
          : null}
        {index < siblings.length - 1
          ? item(
              SendToBack,
              t('workspace.layers.toBack'),
              run(() => edits.move(layer.id, { parent: parentId, above: null })),
            )
          : null}
        {canChangeFrame
          ? item(FolderInput, t('workspace.layers.moveTo'), () => setView('frames'))
          : null}
        {parent?.hidden ? null : (
          <>
            <Separator className="my-1" />
            {layer.hidden
              ? item(
                  Eye,
                  t('workspace.layers.showAction'),
                  run(() => edits.hide(layer.id, false)),
                )
              : item(
                  EyeOff,
                  t('workspace.layers.hideAction'),
                  run(() => edits.hide(layer.id, true)),
                )}
            {layer.hidden
              ? null
              : layer.locked
                ? item(
                    LockOpen,
                    t('workspace.layers.unlockAction'),
                    run(() => edits.lock(layer.id, false)),
                  )
                : item(
                    Lock,
                    t('workspace.layers.lockAction'),
                    run(() => edits.lock(layer.id, true)),
                  )}
          </>
        )}
        <Separator className="my-1" />
        {item(
          Trash,
          t(
            layer.children.length > 0
              ? 'workspace.layers.deleteWithContents'
              : 'workspace.layers.delete',
          ),
          run(() => edits.remove(layer.id)),
          true,
        )}
      </div>
    </>
  );
}

import { listFrames, WHOLE_BOARD, type Scene } from '@lazy-breaker/core';
import { Button, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useWhiteboardFrames, useWhiteboardSaver } from '../lib/hooks';
import { renderFrame } from '../lib/render';
import { useIsDark } from '@/shared/use-is-dark';
import { BlobImage } from './BlobImage';

export interface FramePick {
  whiteboardId: string;
  /** null = papannya ditautkan tanpa gambar (papan masih kosong atau belum bisa dimuat). */
  frameId: string | null;
}

interface Option {
  elementId: string;
  name: string;
  wide: boolean;
}

type BoardState = { kind: 'loading' | 'error' } | { kind: 'ready'; scene: Scene };

/** Pilih papan tulis lalu bingkainya untuk gambar kartu (06 §4.2). */
export function FramePicker({
  open,
  boards,
  initial,
  onClose,
  onPick,
}: {
  open: boolean;
  boards: { id: string; title: string }[];
  initial: { whiteboardId: string; elementId: string | null } | null;
  onClose: () => void;
  onPick: (pick: FramePick) => void;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <SheetContent className="max-h-[90dvh] overflow-y-auto">
        <SheetTitle>{t('workspace.frames.title')}</SheetTitle>
        <SheetDescription>{t('workspace.frames.hint')}</SheetDescription>
        {open ? (
          <PickerForm boards={boards} initial={initial} onClose={onClose} onPick={onPick} />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function PickerForm({
  boards,
  initial,
  onClose,
  onPick,
}: Omit<Parameters<typeof FramePicker>[0], 'open'>) {
  const { t } = useTranslation();
  const saver = useWhiteboardSaver();
  const frames = useWhiteboardFrames();
  const [boardId, setBoardId] = useState(
    boards.find((b) => b.id === initial?.whiteboardId)?.id ?? boards[0]?.id ?? '',
  );
  const [chosen, setChosen] = useState(initial?.elementId ?? null);
  const [loaded, setLoaded] = useState<{ id: string; state: BoardState } | null>(null);
  const [saving, setSaving] = useState(false);
  const board: BoardState = loaded?.id === boardId ? loaded.state : { kind: 'loading' };

  useEffect(() => {
    if (!saver || !boardId) return;
    const run = { cancelled: false };
    const finish = (state: BoardState) => {
      if (!run.cancelled) setLoaded({ id: boardId, state });
    };
    saver.load(boardId).then(
      (scene) => finish({ kind: 'ready', scene: scene as Scene }),
      (error: unknown) => {
        console.error('Gagal memuat papan untuk dipilih', error);
        finish({ kind: 'error' });
      },
    );
    return () => {
      run.cancelled = true;
    };
  }, [boardId, saver]);

  const found = board.kind === 'ready' ? listFrames(board.scene) : [];
  const options: Option[] = [
    ...found.map((f, i) => ({
      elementId: f.elementId,
      name: f.name || t('workspace.frames.untitled', { number: i + 1 }),
      wide: f.width >= f.height,
    })),
    { elementId: WHOLE_BOARD, name: t('workspace.frames.wholeBoard'), wide: true },
  ];
  const value =
    options.find((o) => o.elementId === chosen)?.elementId ?? options[0]?.elementId ?? WHOLE_BOARD;

  const submit = async () => {
    if (!frames) return;
    setSaving(true);
    let frameId: string | null = null;
    try {
      frameId = (await frames.attach(boardId, value))?.id ?? null;
    } catch (error) {
      // Isi papan belum bisa dimuat (offline): papannya tetap bisa ditautkan.
      console.error('Bingkai belum bisa digambar', error);
    }
    onPick({ whiteboardId: boardId, frameId });
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-medium">
        {t('workspace.frames.board')}
        <select
          value={boardId}
          onChange={(e) => setBoardId(e.target.value)}
          className="h-11 w-full min-w-0 rounded-md border border-input bg-card px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm"
        >
          {boards.map((b) => (
            <option key={b.id} value={b.id}>
              {b.title}
            </option>
          ))}
        </select>
      </label>
      {board.kind === 'loading' ? (
        <p className="text-sm text-muted-foreground" aria-busy="true">
          {t('workspace.editor.loading')}
        </p>
      ) : (
        <>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">{t('workspace.frames.part')}</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {options.map((option) => (
                <label
                  key={`${boardId}-${option.elementId}`}
                  className="flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border bg-card has-checked:ring-2 has-checked:ring-sky has-focus-visible:ring-4 has-focus-visible:ring-ring/30"
                >
                  <input
                    type="radio"
                    name="whiteboard-frame"
                    className="sr-only"
                    checked={value === option.elementId}
                    onChange={() => setChosen(option.elementId)}
                  />
                  <Preview scene={board.kind === 'ready' ? board.scene : null} option={option} />
                  <span className="truncate border-t px-3 py-2 text-sm" title={option.name}>
                    {option.name}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {board.kind === 'error' ? (
            <p role="alert" className="text-sm text-muted-foreground">
              {t('workspace.frames.loadError')}
            </p>
          ) : found.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('workspace.frames.empty')}</p>
          ) : null}
        </>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          {t('focus.cancel')}
        </Button>
        <Button
          type="button"
          disabled={saving || board.kind === 'loading'}
          onClick={() => void submit()}
        >
          {saving ? t('workspace.frames.attaching') : t('workspace.frames.attach')}
        </Button>
      </div>
    </div>
  );
}

function Preview({ scene, option }: { scene: Scene | null; option: Option }) {
  const theme = useIsDark() ? 'dark' : 'light';
  const [blob, setBlob] = useState<Blob | null>(null);
  const { elementId } = option;
  useEffect(() => {
    if (!scene || scene.elements.length === 0) return;
    const run = { cancelled: false };
    renderFrame(scene, elementId, theme).then(
      (next) => {
        if (!run.cancelled) setBlob(next);
      },
      (error: unknown) => console.error('Pratinjau bingkai gagal', error),
    );
    return () => {
      run.cancelled = true;
    };
  }, [scene, elementId, theme]);
  return (
    <span className="flex h-28 justify-center overflow-hidden bg-muted">
      {blob ? <BlobImage blob={blob} wide={option.wide} /> : null}
    </span>
  );
}

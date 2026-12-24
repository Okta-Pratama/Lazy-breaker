import type { RowOf } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { ChevronRight, Frame, PenLine } from 'lucide-react';
import { Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import {
  FrameCover,
  frameLink,
  FramePicker,
  useLinkedFrame,
  type FramePick,
} from '@/features/workspace';

/** Bagian "Gambar rancangan" di detail kartu: papan tulis atau salah satu bingkainya. */
export function CardDesign({
  whiteboards,
  whiteboardId,
  frameId,
  readOnly,
  onChange,
}: {
  whiteboards: Pick<RowOf<'whiteboards'>, 'id' | 'title'>[];
  whiteboardId: string | null;
  frameId: string | null;
  readOnly: boolean;
  onChange: (pick: FramePick | null) => void;
}) {
  const { t } = useTranslation();
  const [picking, setPicking] = useState(false);
  const linked = useLinkedFrame(frameId);
  const board = whiteboards.find((b) => b.id === whiteboardId);
  const frame = linked?.row;
  const removed = Boolean(frame?.removed_at);

  return (
    <section aria-labelledby="card-design" className="flex flex-col gap-2">
      <h3 id="card-design" className="text-sm font-medium">
        {t('focus.card.design.title')}
      </h3>
      {board ? (
        <Link
          to={frameLink(board.id, removed ? undefined : frame?.element_id)}
          className="group overflow-hidden rounded-lg border bg-card outline-none focus-visible:ring-4 focus-visible:ring-ring/30"
        >
          {frameId && !removed ? (
            <span className="block border-b">
              <FrameCover frameId={frameId} size="detail" />
            </span>
          ) : null}
          <span className="flex min-h-14 items-center gap-3 px-3 py-2">
            {frameId && !removed ? null : (
              <PenLine aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1 text-sm">
              <span className="block truncate font-medium">
                {(!removed && frame?.name) || board.title}
              </span>
              <span className="block truncate text-muted-foreground">
                {!removed && frame?.name ? board.title : t('focus.card.openWhiteboard')}
              </span>
            </span>
            <ChevronRight
              aria-hidden="true"
              strokeWidth={1.75}
              className="size-4 shrink-0 text-muted-foreground"
            />
          </span>
        </Link>
      ) : null}
      {board && removed ? (
        <p className="text-sm text-muted-foreground">{t('focus.card.design.removed')}</p>
      ) : null}
      {board ? null : (
        <p className="text-sm text-muted-foreground">
          {whiteboards.length === 0 ? t('focus.card.design.noBoards') : t('focus.card.design.hint')}
        </p>
      )}
      {readOnly || whiteboards.length === 0 ? null : (
        <div className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant={board ? 'ghost' : 'outline'}
            onClick={() => setPicking(true)}
          >
            {board ? null : <Frame aria-hidden="true" strokeWidth={1.75} />}
            {board ? t('focus.card.design.change') : t('focus.card.design.pick')}
          </Button>
          {board ? (
            <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}>
              {t('focus.card.design.detach')}
            </Button>
          ) : null}
        </div>
      )}
      {picking ? (
        <Suspense fallback={null}>
          <FramePicker
            open
            boards={whiteboards}
            initial={whiteboardId ? { whiteboardId, elementId: frame?.element_id ?? null } : null}
            onClose={() => setPicking(false)}
            onPick={(pick) => {
              setPicking(false);
              onChange(pick);
            }}
          />
        </Suspense>
      ) : null}
    </section>
  );
}

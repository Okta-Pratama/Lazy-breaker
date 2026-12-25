import {
  LINK_BACK,
  readPrototype,
  type LinkMove,
  type PrototypeLink,
  type PrototypePage,
  type Scene,
} from '@lazy-breaker/core';
import { Button, cn, Sheet, SheetContent, SheetTitle } from '@lazy-breaker/ui';
import { RotateCcw, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { renderFrame } from '../lib/render';
import { useIsDark } from '@/shared/use-is-dark';

const OPPOSITE: Record<LinkMove, LinkMove> = {
  instant: 'instant',
  dissolve: 'dissolve',
  'slide-left': 'slide-right',
  'slide-right': 'slide-left',
  'slide-up': 'slide-down',
  'slide-down': 'slide-up',
};
/** Halaman baru masuk, yang lama keluar ke arah yang sama. */
const ENTER: Record<LinkMove, string> = {
  instant: '',
  dissolve: 'animate-in fade-in-0',
  'slide-left': 'animate-in slide-in-from-right-full',
  'slide-right': 'animate-in slide-in-from-left-full',
  'slide-up': 'animate-in slide-in-from-bottom-full',
  'slide-down': 'animate-in slide-in-from-top-full',
};
const LEAVE: Record<LinkMove, string> = {
  instant: 'hidden',
  dissolve: '',
  'slide-left': 'animate-out slide-out-to-left-full fill-mode-forwards',
  'slide-right': 'animate-out slide-out-to-right-full fill-mode-forwards',
  'slide-up': 'animate-out slide-out-to-top-full fill-mode-forwards',
  'slide-down': 'animate-out slide-out-to-bottom-full fill-mode-forwards',
};
const MOVE_MS = 300;
/** Cukup tajam untuk halaman laptop di layar rapat. */
const PAGE_MAX_SIDE = 2400;

interface Visit {
  page: string;
  move: LinkMove;
}

/** Rancangan setinggi layar yang bisa diketuk (06 §4.9). */
export function PrototypePlayer({ scene, onClose }: { scene: Scene; onClose: () => void }) {
  const { t } = useTranslation();
  const dark = useIsDark();
  const prototype = useMemo(() => readPrototype(scene.elements), [scene]);
  const [trail, setTrail] = useState<Visit[]>([]);
  /** Halaman yang sedang keluar, dan geraknya; `step` memulai ulang animasinya. */
  const [change, setChange] = useState<{ from: string | null; move: LinkMove; step: number }>({
    from: null,
    move: 'instant',
    step: 0,
  });
  const [flash, setFlash] = useState(0);
  const { images, load } = usePageImages(scene, dark ? 'dark' : 'light');
  const [stage, setStage] = useState<HTMLDivElement | null>(null);
  const room = useSize(stage);

  const pages = prototype?.pages ?? [];
  const find = (id: string | null | undefined) => pages.find((p) => p.id === id);
  const page = find(trail.at(-1)?.page ?? prototype?.start);
  const leaving = find(change.from);
  const nameOf = (p: PrototypePage) =>
    p.name || t('workspace.prototype.unnamed', { number: pages.indexOf(p) + 1 });

  const pageId = page?.id;
  useEffect(() => {
    if (!prototype || !pageId) return;
    load(pageId);
    // Tujuannya disiapkan lebih dulu, supaya ketukan langsung terasa.
    const here = prototype.pages.find((p) => p.id === pageId);
    for (const spot of here?.spots ?? []) if (spot.link.to !== LINK_BACK) load(spot.link.to);
  }, [prototype, pageId, load]);
  useEffect(() => {
    if (!change.from) return;
    const timer = window.setTimeout(() => setChange((c) => ({ ...c, from: null })), MOVE_MS);
    return () => window.clearTimeout(timer);
  }, [change]);
  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => setFlash(0), 600);
    return () => window.clearTimeout(timer);
  }, [flash]);

  const go = (move: LinkMove, next: Visit[]) => {
    setTrail(next);
    setChange((c) => ({ from: page?.id ?? null, move, step: c.step + 1 }));
  };
  const tap = (link: PrototypeLink) => {
    if (link.to !== LINK_BACK) {
      go(link.move, [...trail, { page: link.to, move: link.move }]);
      return;
    }
    const last = trail.at(-1);
    if (last) go(OPPOSITE[last.move], trail.slice(0, -1));
  };

  const scale =
    page && room ? Math.min(room.width / page.width, room.height / page.height, 2) : null;
  const sheet = (p: PrototypePage, active: boolean) => {
    const image = images[p.id];
    return (
      <div
        key={`${p.id} ${String(active ? change.step : change.step - 1)}`}
        className={cn(
          'absolute inset-0 bg-white duration-300 ease-out motion-reduce:animate-none dark:bg-background',
          active ? ENTER[change.move] : LEAVE[change.move],
        )}
        inert={!active}
      >
        {image === 'error' ? (
          <p role="alert" className="p-4 text-sm">
            {t('workspace.prototype.error')}
          </p>
        ) : image ? (
          <img src={image} alt={nameOf(p)} draggable={false} className="size-full select-none" />
        ) : (
          <div className="size-full animate-pulse bg-secondary" aria-busy="true" />
        )}
        {active
          ? p.spots.map((spot) => {
              const target = find(spot.link.to);
              const label = target
                ? t('workspace.prototype.open', { name: nameOf(target) })
                : t('workspace.prototype.actions.back');
              return (
                <button
                  key={spot.id}
                  type="button"
                  aria-label={spot.name ? `${spot.name}: ${label}` : label}
                  onClick={(e) => {
                    e.stopPropagation();
                    tap(spot.link);
                  }}
                  style={{
                    left: `${String((spot.x / p.width) * 100)}%`,
                    top: `${String((spot.y / p.height) * 100)}%`,
                    width: `${String((spot.width / p.width) * 100)}%`,
                    height: `${String((spot.height / p.height) * 100)}%`,
                  }}
                  className={cn(
                    'absolute cursor-pointer rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                    flash > 0 && 'bg-sky/25 ring-2 ring-sky',
                  )}
                />
              );
            })
          : null}
      </div>
    );
  };

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        aria-describedby={undefined}
        className="w-full gap-0 border-0 bg-secondary p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:p-0"
      >
        <div className="flex h-13 shrink-0 items-center gap-1 px-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('workspace.prototype.close')}
            onClick={onClose}
          >
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <SheetTitle className="min-w-0 flex-1 truncate text-center font-medium">
            {page ? nameOf(page) : t('workspace.prototype.title')}
          </SheetTitle>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('workspace.prototype.restart')}
            title={t('workspace.prototype.restart')}
            disabled={trail.length === 0}
            onClick={() => go('instant', [])}
          >
            <RotateCcw aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
        <div className="min-h-0 flex-1 px-3 pb-3 sm:px-6 sm:pb-6">
          <div ref={setStage} className="grid size-full place-items-center">
            {page && scale ? (
              // Ketukan di luar benda yang tersambung menunjukkan mana saja yang bisa diketuk.
              <div
                onClick={() => setFlash((n) => n + 1)}
                style={{ width: page.width * scale, height: page.height * scale }}
                className="relative overflow-hidden rounded-lg shadow-sm"
              >
                {leaving && leaving !== page ? sheet(leaving, false) : null}
                {sheet(page, true)}
              </div>
            ) : null}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Gambar halaman dibuat saat pertama dibutuhkan, dan dilepas saat prototipe ditutup. */
function usePageImages(scene: Scene, theme: 'light' | 'dark') {
  const [images, setImages] = useState<Record<string, string | undefined>>({});
  const asked = useRef(new Set<string>());
  const urls = useRef<string[]>([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const made = urls.current;
    const known = asked.current;
    return () => {
      alive.current = false;
      for (const url of made) URL.revokeObjectURL(url);
      made.length = 0;
      known.clear();
    };
  }, []);
  const load = useMemo(
    () => (id: string) => {
      if (asked.current.has(id)) return;
      asked.current.add(id);
      renderFrame(scene, id, theme, PAGE_MAX_SIDE)
        .then((blob) => {
          if (!alive.current) return;
          const url = URL.createObjectURL(blob);
          urls.current.push(url);
          setImages((old) => ({ ...old, [id]: url }));
        })
        .catch((error: unknown) => {
          console.error('Halaman prototipe gagal digambar', error);
          if (alive.current) setImages((old) => ({ ...old, [id]: 'error' }));
        });
    },
    [scene, theme],
  );
  return { images, load };
}

function useSize(element: HTMLElement | null) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return size;
}

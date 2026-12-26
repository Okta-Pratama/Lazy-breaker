import { cn, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import {
  Check,
  Image,
  Monitor,
  Smartphone,
  SquareDashed,
  Tablet,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { DragEvent, MouseEvent, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { COMPONENTS, DESIGN_MIME, FRAMES, ICON_ITEMS, type DesignItem } from '../lib/design-items';
import { ICONS } from '../lib/icons';
import { SavedDesigns } from './SavedDesigns';
import { PrototypePanel, type PrototypePanelProps } from './PrototypePanel';
import {
  CanvasSheet,
  CanvasSheetBody,
  PanelTabs,
  StylePanel,
  StyleSheet,
  type StylePanelProps,
} from './StylePanel';

export type DesignTab = 'style' | 'components' | 'prototype';

/** Panel Rancang (06 §4.3, §4.5): menempel di kanan pada layar lebar, lembar dari bawah di HP. */
export function DesignPanel({
  tab,
  docked,
  style,
  prototype,
  name,
  onTab,
  onPick,
  onSave,
}: {
  tab: DesignTab | null;
  docked: boolean;
  /** `null` = papan belum selesai dipasang; tempat panelnya tetap disediakan. */
  style: StylePanelProps | null;
  prototype: PrototypePanelProps | null;
  /** Nama yang terpilih, untuk judul lembar di HP dan nama awal Komponen saya. */
  name: string | null;
  onTab: (tab: DesignTab | null) => void;
  onPick: (item: DesignItem, byPointer: boolean) => void;
  /** Simpan yang terpilih ke Komponen saya; hasilnya pesan bila gagal. */
  onSave: (name: string) => Promise<string | null>;
}) {
  const { t } = useTranslation();
  const items = { selection: name, onPick, onSave };
  if (docked) {
    if (!tab) return null;
    return (
      <aside
        aria-label={t('workspace.design.title')}
        className="flex w-69 shrink-0 flex-col border-l"
      >
        <div className="p-4 pb-3">
          <PanelTabs
            value={tab}
            tabs={[
              { key: 'style', label: t('workspace.style.title') },
              { key: 'components', label: t('workspace.design.components') },
              { key: 'prototype', label: t('workspace.prototype.title') },
            ]}
            onChange={onTab}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {tab === 'style' ? (
            style && <StylePanel {...style} />
          ) : tab === 'prototype' ? (
            prototype && <PrototypePanel {...prototype} />
          ) : (
            <>
              <Items draggable {...items} />
              <p className="mt-4 text-sm text-muted-foreground">{t('workspace.design.hintDrag')}</p>
            </>
          )}
        </div>
      </aside>
    );
  }
  return (
    <>
      {tab === 'style' && style ? (
        <StyleSheet {...style} name={name} onClose={() => onTab(null)} />
      ) : null}
      {tab === 'prototype' && prototype ? (
        <CanvasSheet
          label={t('workspace.prototype.title')}
          title={prototype.reading.source && name ? name : t('workspace.prototype.title')}
          closeLabel={t('workspace.prototype.closePanel')}
          onClose={() => onTab(null)}
        >
          <CanvasSheetBody>
            <PrototypePanel {...prototype} tall />
          </CanvasSheetBody>
        </CanvasSheet>
      ) : null}
      <Sheet open={tab === 'components'} onOpenChange={(next) => (next ? undefined : onTab(null))}>
        <SheetContent className="max-h-[85dvh] overflow-y-auto">
          <SheetTitle>{t('workspace.design.title')}</SheetTitle>
          <SheetDescription>{t('workspace.design.hintTap')}</SheetDescription>
          <Items {...items} />
        </SheetContent>
      </Sheet>
    </>
  );
}

function Items({
  draggable = false,
  selection,
  onPick,
  onSave,
}: {
  draggable?: boolean;
  selection: string | null;
  onSave: (name: string) => Promise<string | null>;
  onPick: (item: DesignItem, byPointer: boolean) => void;
}) {
  const { t } = useTranslation();
  const pickable = (item: DesignItem) => ({
    type: 'button' as const,
    draggable,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.setData(DESIGN_MIME, `${item.type}:${item.kind}`);
      e.dataTransfer.effectAllowed = 'copy';
    },
    // `detail` 0 = ditekan lewat keyboard.
    onClick: (e: MouseEvent) => onPick(item, e.detail > 0),
  });
  const grab = draggable && 'cursor-grab active:cursor-grabbing';
  const tile = (item: DesignItem, children: ReactNode) => (
    <button
      key={item.kind}
      {...pickable(item)}
      className={cn(
        'flex h-18 min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg border bg-card px-2 text-sm outline-none hover:border-muted-foreground/60 focus-visible:ring-4 focus-visible:ring-ring/30',
        grab,
      )}
    >
      {children}
    </button>
  );
  const icon = 'size-5 text-muted-foreground';
  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="design-frames">
        <h2 id="design-frames" className="mb-2 text-sm font-medium">
          {t('workspace.design.frames')}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {FRAMES.map((item) => {
            const Icon = FRAME_ICONS[item.kind] ?? SquareDashed;
            return tile(
              item,
              <>
                <Icon aria-hidden="true" strokeWidth={1.75} className={icon} />
                {t(`workspace.design.items.${item.kind}`)}
              </>,
            );
          })}
        </div>
      </section>
      <SavedDesigns selection={selection} onSave={onSave} pickable={pickable} />
      <section aria-labelledby="design-components">
        <h2 id="design-components" className="mb-2 text-sm font-medium">
          {t('workspace.design.components')}
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {COMPONENTS.map((item) =>
            tile(item, <Sketch kind={item.kind} name={t(`workspace.design.items.${item.kind}`)} />),
          )}
        </div>
      </section>
      <section aria-labelledby="design-icons">
        <h2 id="design-icons" className="mb-2 text-sm font-medium">
          {t('workspace.design.icons')}
        </h2>
        <div
          className={cn(
            'grid gap-1',
            draggable ? 'grid-cols-6' : 'grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))]',
          )}
        >
          {ICON_ITEMS.map((item) => {
            if (item.type !== 'icon') return null;
            const Icon = ICONS[item.kind];
            const name = t(`workspace.design.iconNames.${item.kind}`);
            return (
              <button
                key={item.kind}
                {...pickable(item)}
                aria-label={name}
                title={name}
                className={cn(
                  'grid h-9 place-items-center rounded-md outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring',
                  draggable ? grab : 'h-11',
                )}
              >
                <Icon aria-hidden="true" strokeWidth={1.75} className="size-5" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

const FRAME_ICONS: Partial<Record<DesignItem['kind'], LucideIcon>> = {
  phone: Smartphone,
  tablet: Tablet,
  laptop: Monitor,
};

/** Namanya digambar seperti bentuknya, jadi tidak perlu ikon dan keterangan terpisah. */
function Sketch({ kind, name }: { kind: DesignItem['kind']; name: string }) {
  const line = (
    <span aria-hidden="true" className="h-1 w-4/5 rounded-full bg-muted-foreground/40" />
  );
  switch (kind) {
    case 'button':
      return (
        <span className="rounded-md bg-primary px-4 py-1.5 text-primary-foreground">{name}</span>
      );
    case 'input':
      return (
        <span className="w-4/5 rounded-md border border-muted-foreground/60 px-2 py-1.5 text-left text-muted-foreground">
          {name}
        </span>
      );
    case 'card':
      return (
        <span className="flex h-12 w-4/5 items-center justify-center rounded-md border border-muted-foreground/60">
          {name}
        </span>
      );
    case 'list':
      return (
        <>
          {line}
          {name}
          {line}
        </>
      );
    case 'topbar':
      return (
        <span className="w-full border-b-2 border-foreground/70 pb-1.5 text-center">{name}</span>
      );
    case 'navbar':
      return (
        <span className="w-full border-t-2 border-foreground/70 pt-1.5 text-center">{name}</span>
      );
    case 'tabs':
      return (
        <span className="flex w-4/5 rounded-md bg-secondary p-1">
          <span className="flex-1 rounded-sm bg-card py-0.5 text-center shadow-xs">{name}</span>
          <span className="flex-1" />
        </span>
      );
    case 'dialog':
      return (
        <span className="flex h-12 w-4/5 items-center justify-center rounded-lg border shadow-md">
          {name}
        </span>
      );
    case 'switch':
      return (
        <span className="flex items-center gap-2">
          {name}
          <span
            aria-hidden="true"
            className="flex h-4 w-7 justify-end rounded-full bg-primary p-0.5"
          >
            <span className="size-3 rounded-full bg-primary-foreground" />
          </span>
        </span>
      );
    case 'checkbox':
      return (
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-4 place-items-center rounded-sm bg-primary text-primary-foreground"
          >
            <Check strokeWidth={3} className="size-3" />
          </span>
          {name}
        </span>
      );
    case 'avatar':
      return (
        <>
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-full bg-secondary text-muted-foreground"
          >
            <User strokeWidth={1.75} className="size-4" />
          </span>
          {name}
        </>
      );
    default:
      return (
        <>
          <Image aria-hidden="true" strokeWidth={1.75} className="size-5 text-muted-foreground" />
          {name}
        </>
      );
  }
}

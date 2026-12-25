import { cn, Sheet, SheetContent, SheetDescription, SheetTitle } from '@lazy-breaker/ui';
import { Image, Monitor, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { COMPONENTS, DESIGN_MIME, FRAMES, type DesignItem } from '../lib/design-items';
import { PanelTabs, StylePanel, StyleSheet, type StylePanelProps } from './StylePanel';

export type DesignTab = 'style' | 'components';

/** Panel Rancang (06 §4.3, §4.5): menempel di kanan pada layar lebar, lembar dari bawah di HP. */
export function DesignPanel({
  tab,
  docked,
  style,
  name,
  onTab,
  onPick,
}: {
  tab: DesignTab | null;
  docked: boolean;
  /** `null` = papan belum selesai dipasang; tempat panelnya tetap disediakan. */
  style: StylePanelProps | null;
  /** Nama yang terpilih, untuk judul lembar di HP. */
  name: string | null;
  onTab: (tab: DesignTab | null) => void;
  onPick: (item: DesignItem, byPointer: boolean) => void;
}) {
  const { t } = useTranslation();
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
            ]}
            onChange={onTab}
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {tab === 'style' ? (
            style && <StylePanel {...style} />
          ) : (
            <>
              <Items draggable onPick={onPick} />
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
      <Sheet open={tab === 'components'} onOpenChange={(next) => (next ? undefined : onTab(null))}>
        <SheetContent className="max-h-[85dvh] overflow-y-auto">
          <SheetTitle>{t('workspace.design.title')}</SheetTitle>
          <SheetDescription>{t('workspace.design.hintTap')}</SheetDescription>
          <Items onPick={onPick} />
        </SheetContent>
      </Sheet>
    </>
  );
}

function Items({
  draggable = false,
  onPick,
}: {
  draggable?: boolean;
  onPick: (item: DesignItem, byPointer: boolean) => void;
}) {
  const { t } = useTranslation();
  const tile = (item: DesignItem, children: ReactNode) => (
    <button
      key={item.kind}
      type="button"
      draggable={draggable}
      onDragStart={(e) => {
        e.dataTransfer.setData(DESIGN_MIME, `${item.type}:${item.kind}`);
        e.dataTransfer.effectAllowed = 'copy';
      }}
      // `detail` 0 = ditekan lewat keyboard.
      onClick={(e) => onPick(item, e.detail > 0)}
      className={cn(
        'flex h-18 min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg border bg-card px-2 text-sm outline-none hover:border-muted-foreground/60 focus-visible:ring-4 focus-visible:ring-ring/30',
        draggable && 'cursor-grab active:cursor-grabbing',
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
          {FRAMES.map((item) =>
            tile(
              item,
              <>
                {item.kind === 'phone' ? (
                  <Smartphone aria-hidden="true" strokeWidth={1.75} className={icon} />
                ) : (
                  <Monitor aria-hidden="true" strokeWidth={1.75} className={icon} />
                )}
                {t(`workspace.design.items.${item.kind}`)}
              </>,
            ),
          )}
        </div>
      </section>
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
    </div>
  );
}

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
    default:
      return (
        <>
          <Image aria-hidden="true" strokeWidth={1.75} className="size-5 text-muted-foreground" />
          {name}
        </>
      );
  }
}

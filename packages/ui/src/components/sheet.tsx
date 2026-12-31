import { X } from 'lucide-react';
import { Dialog as SheetPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useReturnFocus } from '../lib/use-return-focus';
import { Button } from './button';

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;

type Side = 'bottom' | 'left' | 'right';

const sideClasses: Record<Side, string> = {
  bottom:
    'max-h-[90dvh] overflow-y-auto max-sm:inset-x-0 max-sm:bottom-0 max-sm:rounded-t-xl max-sm:border-t max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))] max-sm:data-[state=open]:slide-in-from-bottom max-sm:data-[state=closed]:slide-out-to-bottom',
  left: 'inset-y-0 left-0 h-full w-72 border-r data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left',
  right:
    'inset-y-0 right-0 h-full w-72 border-l data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right',
};

// Panel yang menempel di tepi bawah wajar di HP (dekat jempol), tetapi janggal di layar lebar (T7).
const desktopClasses = {
  center:
    'sm:top-1/2 sm:left-1/2 sm:w-[calc(100%-5rem)] sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:border sm:data-[state=open]:fade-in-0 sm:data-[state=open]:zoom-in-95 sm:data-[state=closed]:fade-out-0 sm:data-[state=closed]:zoom-out-95',
  right:
    'sm:inset-y-0 sm:right-0 sm:h-full sm:max-h-none sm:w-[28rem] sm:rounded-l-xl sm:border-l sm:data-[state=open]:slide-in-from-right sm:data-[state=closed]:slide-out-to-right',
};

/**
 * Di layar sentuh, isian pertama yang langsung terpilih memunculkan papan ketik yang menutupi separuh
 * lembar. Isian yang memang harus segera diketik (cari, nama papan baru) memakai `autoFocus`.
 */
function focusPanelOnTouch(event: Event) {
  if (!window.matchMedia('(pointer: coarse)').matches) return;
  event.preventDefault();
  (event.currentTarget as HTMLElement | null)?.focus();
}

/** Terpisah dari `SheetContent` karena baru dipasang saat lembarnya terbuka (lihat `useReturnFocus`). */
function SheetPanel(props: ComponentProps<typeof SheetPrimitive.Content>) {
  return <SheetPrimitive.Content onCloseAutoFocus={useReturnFocus()} {...props} />;
}

export function SheetContent({
  className,
  side = 'bottom',
  desktop = 'center',
  onOpenAutoFocus = focusPanelOnTouch,
  children,
  ...props
}: ComponentProps<typeof SheetPrimitive.Content> & {
  side?: Side;
  /**
   * Letak panel `bottom` di layar ≥640px: isian pendek di tengah, detail dan ubah di panel kanan
   * supaya daftar di belakangnya tetap terlihat (gaya-desain §5).
   */
  desktop?: 'center' | 'right';
}) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
      <SheetPanel
        onOpenAutoFocus={onOpenAutoFocus}
        className={cn(
          'fixed z-50 flex flex-col gap-6 bg-popover p-5 shadow-lg outline-none duration-200 ease-out data-[state=open]:animate-in data-[state=closed]:animate-out sm:p-6',
          // Jarak atasnya dipegang `SheetHeader`, supaya ia menempel tepat di tepi saat isi digulir.
          'has-[>[data-slot=sheet-header]]:pt-0',
          sideClasses[side],
          side === 'bottom' && desktopClasses[desktop],
          className,
        )}
        {...props}
      >
        {children}
      </SheetPanel>
    </SheetPrimitive.Portal>
  );
}

export function SheetTitle({ className, ...props }: ComponentProps<typeof SheetPrimitive.Title>) {
  return (
    <SheetPrimitive.Title
      className={cn('text-base leading-snug font-semibold tracking-tight', className)}
      {...props}
    />
  );
}

/**
 * Judul dan tombol tutup untuk panel setinggi layar, tetap terlihat saat isinya digulir. Di HP panel
 * itu menutup seluruh layar, jadi tidak ada latar yang bisa diketuk untuk keluar.
 */
export function SheetHeader({
  children,
  closeLabel,
  quiet = false,
  picture,
}: {
  children: ReactNode;
  closeLabel: string;
  /** Isinya punya judul besar sendiri, jadi nama panelnya cukup kecil. */
  quiet?: boolean;
  /** Gambar kecil di ujung judul, berdiri di garis tanah seperti kepala halaman. */
  picture?: ReactNode;
}) {
  return (
    <div
      data-slot="sheet-header"
      className={cn(
        'sticky top-0 z-10 -mx-5 flex items-center justify-between gap-4 bg-popover pt-[max(0.75rem,env(safe-area-inset-top))] pr-2 pl-5 sm:-mx-6 sm:pr-3 sm:pl-6',
        picture ? 'mb-1 border-b-[3px] border-art-leaf' : '-mb-4 pb-2',
      )}
    >
      <SheetTitle className={quiet ? 'text-sm font-normal text-muted-foreground' : undefined}>
        {children}
      </SheetTitle>
      {picture ? <div className="-mb-px ml-auto w-24 shrink-0 self-end">{picture}</div> : null}
      <SheetClose asChild>
        <Button variant="ghost" size="icon" aria-label={closeLabel}>
          <X aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </SheetClose>
    </div>
  );
}

export function SheetDescription({
  className,
  ...props
}: ComponentProps<typeof SheetPrimitive.Description>) {
  return (
    <SheetPrimitive.Description
      // 4px dari judul, bukan sejauh jarak ke isinya.
      className={cn('-mt-5 text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

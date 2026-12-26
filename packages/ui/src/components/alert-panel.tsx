import { AlertDialog } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { useReturnFocus } from '../lib/use-return-focus';

/** Kotak di tengah layar untuk `ConfirmDialog` dan `ChoiceDialog`: judul, keterangan, lalu tombolnya. */
export function AlertPanel({
  heading,
  description,
  children,
  // `ref` ikut di sini: Radix memakainya untuk tahu kapan kotaknya selesai ditutup.
  ...props
}: Omit<ComponentProps<typeof AlertDialog.Content>, 'className' | 'title'> & {
  heading: string;
  description?: ReactNode;
}) {
  const returnFocus = useReturnFocus();
  return (
    <AlertDialog.Content
      onCloseAutoFocus={returnFocus}
      className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-1 rounded-xl border bg-popover p-6 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
      {...props}
    >
      <AlertDialog.Title className="text-base leading-snug font-semibold tracking-tight">
        {heading}
      </AlertDialog.Title>
      {description ? (
        <AlertDialog.Description className="text-sm text-muted-foreground">
          {description}
        </AlertDialog.Description>
      ) : null}
      {children}
    </AlertDialog.Content>
  );
}

export function AlertOverlay() {
  return (
    <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
  );
}

import { AlertDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { AlertOverlay, AlertPanel } from './alert-panel';
import { buttonVariants } from './button';

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  /** Aksi berbahaya (hapus) memakai warna destruktif. */
  destructive?: boolean;
}

/** Pengganti `confirm()` bawaan browser (09 §7): bisa diterjemahkan dan diakses keyboard. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  destructive = false,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertOverlay />
        <AlertPanel heading={title} description={description}>
          <div className="mt-6 flex flex-wrap justify-end gap-4">
            <AlertDialog.Cancel className={buttonVariants({ variant: 'ghost' })}>
              {cancelLabel}
            </AlertDialog.Cancel>
            <AlertDialog.Action
              className={buttonVariants({ variant: destructive ? 'destructive' : 'default' })}
              onClick={onConfirm}
            >
              {confirmLabel}
            </AlertDialog.Action>
          </div>
        </AlertPanel>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

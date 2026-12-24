import { AlertDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { buttonVariants } from './button';

export interface ChoiceDialogOption {
  label: string;
  onSelect: () => void;
  variant?: 'default' | 'outline' | 'ghost' | 'destructive';
}

export interface ChoiceDialogProps {
  open: boolean;
  title: string;
  description?: ReactNode;
  /** Ditampilkan berurutan; yang pertama dianggap pilihan utama. */
  options: readonly ChoiceDialogOption[];
}

/**
 * Pertanyaan dengan beberapa jawaban yang harus dipilih (mis. dialog idle). Tidak bisa ditutup
 * dengan klik di luar atau Escape, karena tanpa jawaban keadaannya menggantung.
 */
export function ChoiceDialog({ open, title, description, options }: ChoiceDialogProps) {
  return (
    <AlertDialog.Root open={open}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content
          onEscapeKeyDown={(e) => e.preventDefault()}
          className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col gap-1 rounded-xl border bg-popover p-6 shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <AlertDialog.Title className="text-base leading-snug font-semibold tracking-tight">
            {title}
          </AlertDialog.Title>
          {description ? (
            <AlertDialog.Description className="text-sm text-muted-foreground">
              {description}
            </AlertDialog.Description>
          ) : null}
          <div className="mt-6 flex flex-col gap-4">
            {options.map((option) => (
              <AlertDialog.Action
                key={option.label}
                className={buttonVariants({ variant: option.variant ?? 'default' })}
                onClick={option.onSelect}
              >
                {option.label}
              </AlertDialog.Action>
            ))}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

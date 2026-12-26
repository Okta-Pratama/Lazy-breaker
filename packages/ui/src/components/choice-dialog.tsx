import { AlertDialog } from 'radix-ui';
import type { ReactNode } from 'react';
import { AlertOverlay, AlertPanel } from './alert-panel';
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
        <AlertOverlay />
        <AlertPanel
          heading={title}
          description={description}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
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
        </AlertPanel>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

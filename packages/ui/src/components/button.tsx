import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/cn';

/**
 * Yang ditekan berbentuk kapsul, yang menampung isi (panel, kartu, isian) bersudut tegas, jadi
 * tombol langsung terbaca sebagai tombol (gaya-desain §8).
 */
export const buttonVariants = cva(
  'group/btn relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out outline-none active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 has-[[data-slot=button-cap]]:justify-between has-[[data-slot=button-cap]]:gap-3.5 has-[[data-slot=button-cap]]:pr-1.5 has-[[data-slot=button-cap]]:pl-5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[18px]',
  {
    variants: {
      variant: {
        // Ujung bulatnya jadi titik jarum saat ditunjuk: satu-satunya biru di tombol.
        default:
          'bg-primary text-primary-foreground [--cap-ink:var(--primary)] [--cap:var(--primary-foreground)] hover:bg-primary/90 hover:[--cap-ink:var(--needle-foreground)] hover:[--cap:var(--needle)]',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'text-foreground/80 hover:bg-secondary hover:text-secondary-foreground',
        outline:
          'border-[1.5px] border-input text-foreground [--cap-ink:var(--foreground)] [--cap:var(--secondary)] hover:border-foreground/45 hover:bg-secondary/60 hover:[--cap-ink:var(--primary-foreground)] hover:[--cap:var(--primary)]',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        /** Tautan di kanan judul bagian ("Papan", "+ Tambah"): garis pudar yang terisi dari kiri. */
        link: 'rounded-sm text-foreground before:absolute before:inset-x-0 before:bottom-2.5 before:h-0.5 before:bg-tick-off after:absolute after:inset-x-0 after:bottom-2.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 active:scale-100',
      },
      size: {
        // 44px: target sentuh minimum (09 §9), termasuk yang paling kecil.
        sm: 'h-11 px-4 [--cap-size:2rem]',
        default: 'h-11 px-5 [--cap-size:2rem]',
        // Tombol utama halaman.
        lg: 'h-12 px-6 text-base [--cap-size:2.25rem]',
        icon: 'size-11 [&_svg:not([class*=size-])]:size-5',
        // Tinggi sentuhnya 44px tanpa menambah tinggi barisnya.
        link: '-my-2 h-11 gap-1.5 text-[15px]',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

const CAP_MOVES = {
  /** Keluar di kanan, masuk lagi dari kiri. */
  forward: {
    out: 'group-hover/btn:translate-x-[180%]',
    in: '-translate-x-[180%] group-hover/btn:translate-x-0',
  },
  /** Jatuh ke bawah, yang baru turun dari atas. */
  down: {
    out: 'group-hover/btn:translate-y-[180%]',
    in: '-translate-y-[180%] group-hover/btn:translate-y-0',
  },
  /** Berputar seperempat (tanda tambah). */
  turn: { out: 'group-hover/btn:rotate-90', in: null },
} as const;

/**
 * Ujung bulat di kanan tombol, berisi ikon tindakannya. Saat ditunjuk, ikonnya bergerak sesuai
 * artinya: panah maju, unduhan turun, tambah berputar. Taruh sesudah tulisan tombol, paling banyak
 * satu atau dua tombol per layar.
 */
export function ButtonCap({
  move = 'forward',
  children,
}: {
  move?: keyof typeof CAP_MOVES;
  children: ReactNode;
}) {
  const icon =
    'col-start-1 row-start-1 grid place-items-center transition-transform duration-300 ease-out';
  return (
    <span
      data-slot="button-cap"
      aria-hidden="true"
      className="grid size-(--cap-size) shrink-0 place-items-center overflow-hidden rounded-full bg-(--cap) text-(--cap-ink) transition-[color,background-color,transform] duration-300 ease-out group-active/btn:scale-90"
    >
      <span className={cn(icon, CAP_MOVES[move].out)}>{children}</span>
      {CAP_MOVES[move].in ? <span className={cn(icon, CAP_MOVES[move].in)}>{children}</span> : null}
    </span>
  );
}

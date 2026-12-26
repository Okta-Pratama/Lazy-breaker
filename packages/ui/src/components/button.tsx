import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

/**
 * Satu bentuk untuk semua tombol; yang membedakan hanya warnanya (gaya-desain §8). Tulisannya sebaris,
 * dan baru turun bila wadahnya lebih sempit dari tulisannya (huruf besar di layar kecil).
 */
export const buttonVariants = cva(
  'relative inline-flex max-w-full min-w-fit shrink-0 items-center justify-center gap-2 rounded-md text-center text-sm font-medium text-balance transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-out outline-none active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[18px]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'text-foreground/80 hover:bg-secondary hover:text-secondary-foreground',
        outline: 'border border-input text-foreground hover:bg-secondary',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        /** Tautan di kanan judul bagian ("Papan", "+ Tambah"). */
        link: 'rounded-sm text-muted-foreground hover:text-foreground active:scale-100',
      },
      size: {
        // 44px: target sentuh minimum (09 §9), termasuk yang paling kecil.
        sm: 'min-h-11 px-4 py-2',
        default: 'min-h-11 px-5 py-2',
        // Tombol utama halaman.
        lg: 'min-h-12 px-6 py-2',
        icon: 'size-11 [&_svg:not([class*=size-])]:size-5',
        // Tinggi sentuhnya 44px tanpa menambah tinggi barisnya.
        link: '-my-2 min-h-11 gap-1.5 text-sm',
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

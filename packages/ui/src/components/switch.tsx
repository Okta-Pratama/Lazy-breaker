import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'role' | 'onChange'> & {
  onCheckedChange: (checked: boolean) => void;
};

/**
 * Sakelar hidup/mati; letak kepalanya ikut menunjukkan keadaannya. Bidang sentuhnya 44px;
 * namanya dari `aria-label` atau `<label>` di sekitarnya.
 */
export function Switch({ className, onCheckedChange, ...props }: SwitchProps) {
  return (
    <span className={cn('relative inline-flex h-11 w-12 shrink-0 items-center', className)}>
      <input
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0 disabled:cursor-default"
        onChange={(event) => onCheckedChange(event.target.checked)}
        {...props}
      />
      <span
        aria-hidden="true"
        className={cn(
          'relative h-7 w-full rounded-full bg-tick-off transition-colors duration-300 ease-out',
          // Garis tepi saat mati: warna dasarnya saja terlalu pudar untuk terlihat sebagai tombol (T64).
          'inset-ring-[1.5px] inset-ring-muted-foreground/70 peer-checked:inset-ring-transparent',
          'peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-50',
          // Kepalanya: memanjang selama ditekan, lalu meluncur ke sisi lain.
          'before:absolute before:top-[0.1875rem] before:left-[0.1875rem] before:size-[1.375rem] before:rounded-full before:bg-switch-knob before:transition-[translate,width,background-color] before:duration-300 before:ease-out',
          'peer-checked:before:translate-x-5 peer-checked:before:bg-primary-foreground peer-active:before:w-[1.625rem] peer-checked:peer-active:before:translate-x-4',
        )}
      />
    </span>
  );
}

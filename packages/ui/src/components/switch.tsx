import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';

export type SwitchProps = Omit<ComponentProps<'input'>, 'type' | 'role' | 'onChange'> & {
  onCheckedChange: (checked: boolean) => void;
};

/**
 * Sakelar hidup/mati. Kepalanya membawa garis seperti jarum: biru saat hidup, rebah dan pudar saat
 * mati, jadi keadaannya terbaca dari bentuk juga, bukan hanya dari warna. Bidang sentuhnya 44px;
 * namanya dari `aria-label` atau `<label>` di sekitarnya.
 */
export function Switch({ className, onCheckedChange, ...props }: SwitchProps) {
  return (
    <span className={cn('relative inline-flex h-11 w-[52px] shrink-0 items-center', className)}>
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
          'relative h-[30px] w-full rounded-full bg-tick-off transition-colors duration-300 ease-out',
          'peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-50',
          // Kepalanya: memanjang selama ditekan, lalu meluncur ke sisi lain.
          'before:absolute before:top-[3px] before:left-[3px] before:h-6 before:w-6 before:rounded-full before:bg-switch-knob before:transition-[translate,width] before:duration-300 before:ease-out',
          'peer-checked:before:translate-x-[22px] peer-active:before:w-7 peer-checked:peer-active:before:translate-x-[18px]',
          // Garis jarumnya.
          'after:absolute after:top-[9px] after:left-[14px] after:h-3 after:w-0.5 after:rotate-90 after:bg-tick-off after:transition-[translate,rotate,background-color] after:duration-300 after:ease-out',
          'peer-checked:after:translate-x-[22px] peer-checked:after:rotate-0 peer-checked:after:bg-switch-needle peer-active:after:translate-x-0.5 peer-checked:peer-active:after:translate-x-5',
        )}
      />
    </span>
  );
}

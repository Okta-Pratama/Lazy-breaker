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
          'peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background peer-disabled:opacity-50',
          // Kepalanya: memanjang selama ditekan, lalu meluncur ke sisi lain.
          'before:absolute before:top-[3px] before:left-[3px] before:size-[22px] before:rounded-full before:bg-switch-knob before:transition-[translate,width] before:duration-300 before:ease-out',
          'peer-checked:before:translate-x-5 peer-active:before:w-[26px] peer-checked:peer-active:before:translate-x-4',
        )}
      />
    </span>
  );
}

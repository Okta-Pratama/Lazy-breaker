import type { ReactNode } from 'react';

export const SELECT_CLASS =
  'h-11 rounded-md border border-input bg-card px-3 text-base font-normal outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:text-sm';

/** `<select>` berlabel (label terlihat, mengikuti gaya TextField). */
export function SelectField({
  label,
  value,
  onChange,
  children,
  className,
  hideLabel = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
  /** Label hanya untuk pembaca layar (mis. di baris anggota yang sudah bernama). */
  hideLabel?: boolean;
}) {
  return (
    <label
      className={`flex max-w-full min-w-0 flex-col gap-2 text-sm font-medium ${className ?? ''}`}
    >
      <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={SELECT_CLASS}>
        {children}
      </select>
    </label>
  );
}

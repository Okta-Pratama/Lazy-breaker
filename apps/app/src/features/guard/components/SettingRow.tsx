import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Baris di halaman Alarm & Kunci: ikon, judul, keterangan, lalu sakelar atau panah. */
export function SettingRow({
  icon: Icon,
  title,
  note,
  children,
}: {
  icon: LucideIcon;
  title: ReactNode;
  note: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="relative flex min-h-16 items-center gap-4 px-5 py-3">
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-medium">{title}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </span>
      {children}
    </li>
  );
}

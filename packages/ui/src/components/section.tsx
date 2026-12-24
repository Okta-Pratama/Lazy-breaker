import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

export interface SectionProps {
  /** Id judulnya; bagian ini dinamai oleh judul itu. */
  id: string;
  title: ReactNode;
  /** Satu tautan, tombol, atau angka pendek di kanan judul. */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Untuk baris judulnya, mis. menyamakan tinggi dua bagian yang bersebelahan. */
  headerClassName?: string;
}

/** Bagian halaman tanpa kotak: judul, satu aksi di kanannya, lalu isinya. */
export function Section({ id, title, action, children, className, headerClassName }: SectionProps) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className={cn('mb-2 flex min-h-7 items-center justify-between gap-4', headerClassName)}>
        <h2 id={id} className="text-base leading-snug font-semibold tracking-tight">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export interface ListRowProps {
  /** Kolom kiri selebar jam: "21.00", "Rab". */
  lead?: ReactNode;
  title: ReactNode;
  /** Keterangan kecil di bawah judul. */
  note?: ReactNode;
  /**
   * Angka pendek atau tombol. Bila judulnya jadi terlalu sempit, bagian ini turun ke bawah judul.
   * Yang lain masuk ke `note`.
   */
  trailing?: ReactNode;
  /** `center` bila tombol di kanan perlu sejajar tengah dengan dua baris tulisannya. */
  align?: 'baseline' | 'center';
  /** Isi tambahan di bawah judul (pilihan lain, pesan gagal). */
  children?: ReactNode;
  className?: string;
  'aria-current'?: 'true';
}

/**
 * Baris daftar. Taruh di `<ul className="divide-y">`. Judul boleh turun baris dan tidak dipotong
 * (gaya-desain §2).
 */
export function ListRow({
  lead,
  title,
  note,
  trailing,
  align = 'baseline',
  children,
  className,
  ...props
}: ListRowProps) {
  const items = align === 'center' ? 'items-center' : 'items-baseline';
  return (
    <li className={cn('relative flex gap-x-4 py-4 lg:py-3', items, className)} {...props}>
      {lead === undefined ? null : (
        <span className="w-12 shrink-0 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
          {lead}
        </span>
      )}
      <div className={cn('flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-2', items)}>
        <div className="min-w-0 flex-[1_1_10rem]">
          <div className="leading-snug font-medium text-pretty">{title}</div>
          {note ? <div className="mt-1 text-sm text-muted-foreground">{note}</div> : null}
        </div>
        {trailing ? (
          <div className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
            {trailing}
          </div>
        ) : null}
        {children ? <div className="w-full">{children}</div> : null}
      </div>
    </li>
  );
}

/** Tautan di judul baris yang bidang sentuhnya sebaris penuh. Tombol di baris itu perlu `relative`. */
export const ROW_LINK_CLASS =
  'outline-none after:absolute after:inset-0 after:rounded-md hover:underline focus-visible:after:ring-2 focus-visible:after:ring-ring';

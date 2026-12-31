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
      <div
        className={cn(
          'mb-2 flex min-h-7 flex-wrap items-center justify-between gap-x-4 gap-y-1',
          headerClassName,
        )}
      >
        {/* Judul panjang turun baris dulu; aksinya baru pindah ke bawah bila judul tinggal 8rem. */}
        <h2
          id={id}
          className="min-w-0 flex-[1_1_8rem] text-base leading-snug font-semibold tracking-tight"
        >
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
  /** Kolom kiri hanya selebar lingkaran, untuk daftar yang tidak berisi jam. */
  narrowLead?: boolean;
  /** Gambar yang membentang setinggi baris, di antara kolom kiri dan judul. Lebarnya 3rem. */
  picture?: ReactNode;
  title: ReactNode;
  /** Keterangan kecil di bawah judul. */
  note?: ReactNode;
  /**
   * Angka pendek atau tombol. Bila judulnya jadi terlalu sempit, bagian ini turun ke bawah judul.
   * Yang lain masuk ke `note`.
   */
  trailing?: ReactNode;
  /**
   * Satu tombol di ujung kanan, mis. lingkaran selesai. Selalu di tengah tinggi barisnya dan tidak
   * pernah turun ke bawah judul.
   */
  control?: ReactNode;
  /**
   * `center` bila tombol di kanan perlu sejajar tengah dengan dua baris tulisannya, `start` bila
   * kolom kirinya lingkaran yang harus sejajar dengan baris pertama judul.
   */
  align?: 'baseline' | 'center' | 'start';
  /** Baris pelengkap (mis. yang sudah lewat): huruf kecil, rapat, dan `trailing` tidak turun. */
  compact?: boolean;
  /**
   * Angka di kanan dibaca menurun (mis. lamanya tiap catatan), jadi judul boleh lebih sempit dulu
   * sebelum angkanya turun ke bawahnya.
   */
  column?: boolean;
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
  narrowLead = false,
  picture,
  title,
  note,
  trailing,
  control,
  align = 'baseline',
  compact = false,
  column = false,
  children,
  className,
  ...props
}: ListRowProps) {
  const items = { baseline: 'items-baseline', center: 'items-center', start: 'items-start' }[align];
  return (
    <li
      className={cn(
        'relative flex flex-wrap gap-x-4 gap-y-1',
        compact ? 'py-1' : 'py-4 lg:py-3',
        items,
        className,
      )}
      {...props}
    >
      {lead === undefined ? null : (
        <span
          className={cn(
            'shrink-0 text-sm whitespace-nowrap text-muted-foreground tabular-nums',
            narrowLead ? 'w-6' : 'w-12',
          )}
        >
          {lead}
        </span>
      )}
      {picture ? (
        <>
          {picture}
          <span className="hidden w-9 shrink-0 @[17rem]:block" />
        </>
      ) : null}
      {/* Lebar dasarnya 5rem: di huruf besar jamnya naik ke atas, bukan judulnya terpotong per huruf. */}
      <div
        className={cn(
          'flex min-w-0 flex-[1_1_5rem] gap-x-4 gap-y-2',
          !compact && 'flex-wrap',
          items,
        )}
      >
        <div
          className={cn(
            'min-w-0',
            compact ? 'flex-1' : column ? 'flex-[1_1_6.25rem]' : 'flex-[1_1_10rem]',
          )}
        >
          <div
            className={cn(
              'leading-snug text-pretty',
              compact ? 'text-sm text-muted-foreground' : 'font-medium',
            )}
          >
            {title}
          </div>
          {note ? (
            <div className={cn('text-sm text-muted-foreground', !compact && 'mt-1')}>{note}</div>
          ) : null}
        </div>
        {trailing ? (
          <div className="max-w-full text-sm whitespace-nowrap text-muted-foreground tabular-nums">
            {trailing}
          </div>
        ) : null}
        {children ? <div className="w-full">{children}</div> : null}
      </div>
      {control ? <div className="ml-auto flex shrink-0 self-center">{control}</div> : null}
    </li>
  );
}

/** Tautan di judul baris yang bidang sentuhnya sebaris penuh. Tombol di baris itu perlu `relative`. */
export const ROW_LINK_CLASS =
  'outline-none after:absolute after:inset-0 after:rounded-md hover:underline focus-visible:after:ring-2 focus-visible:after:ring-ring';

import { cn } from '@lazy-breaker/ui';
import type { CSSProperties, ReactNode } from 'react';

/** Angka besarnya; `--chars` diisi panjang tulisannya. */
const FIGURE_CLASS =
  'text-[length:min(2.75rem,calc(100cqi/var(--chars)/0.58))] leading-[1.2] font-semibold tracking-tight whitespace-nowrap tabular-nums';

/**
 * Kepala halaman bergambar (About #275): judul atau angka besarnya di kiri, gambar kecil milik halaman
 * itu di kanan, keduanya berdiri di satu garis tanah. Dipakai halaman rincian dan Pengaturan.
 */
export function PictureHead({
  as: Title = 'h1',
  title,
  figure,
  above,
  description,
  picture,
  id,
  className,
}: {
  /** `div` bila judulnya sendiri isian. */
  as?: 'h1' | 'h2' | 'div';
  title: ReactNode;
  /** Angka utama halaman, mis. "35 mnt", atau isiannya. Judulnya mengecil jadi keterangan di atasnya. */
  figure?: ReactNode;
  /** Baris kecil di atas judul, mis. tanggal. */
  above?: ReactNode;
  description?: ReactNode;
  picture: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-end justify-between gap-3 border-b-[3px] border-art-leaf sm:gap-8',
        className,
      )}
    >
      <div className="@container min-w-0 flex-1 pb-4 sm:pb-6">
        {above ? <p className="mb-0.5 text-sm text-muted-foreground">{above}</p> : null}
        <Title
          {...(id ? { id } : {})}
          className={
            figure === undefined
              ? 'text-[min(1.625rem,max(24px,7.2vw))] leading-[1.2] font-semibold tracking-tight text-balance wrap-break-word sm:text-[1.75rem]'
              : 'text-sm text-muted-foreground'
          }
        >
          {title}
        </Title>
        {typeof figure !== 'string' ? (
          figure
        ) : (
          <p
            // Angka panjang mengecil secukupnya, supaya selalu sebaris.
            style={{ '--chars': figure.length } as CSSProperties}
            className={FIGURE_CLASS}
          >
            {figure}
          </p>
        )}
        {description ? (
          <p className="mt-1 max-w-[60ch] text-sm text-pretty text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {/* `-mb-px`: kaki gambarnya menyatu dengan garis tanah. */}
      <div className="-mb-px w-[36%] max-w-36 shrink-0 sm:max-w-56 sm:*:w-full">{picture}</div>
    </div>
  );
}

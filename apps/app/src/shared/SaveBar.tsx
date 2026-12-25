import { cn } from '@lazy-breaker/ui';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/**
 * Untuk `<form>` yang memakai `SaveBar`: isinya satu pembungkus, lalu `SaveBar`. Di layar kecil
 * tingginya sampai tepi bawah layar (dikurangi kepala halaman satu baris), supaya tombolnya tetap di
 * bawah walau isiannya sedikit. Di PC isian di kiri, tombolnya di kolom kanan.
 */
export const SAVE_FORM_CLASS =
  'flex flex-col gap-10 max-lg:-mb-6 max-lg:min-h-[calc(100dvh-7.8rem-env(safe-area-inset-top))] sm:max-lg:-mb-10 sm:max-lg:min-h-[calc(100dvh-8.8rem)] lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-x-14';

/**
 * Tombol simpan sebuah formulir. Di layar kecil menempel di bawah supaya tidak perlu dicari dengan
 * menggulir, dan menu bawah disembunyikan selama ia tampil (lihat `AppShell`): salah ketuk di sana
 * membuang isian yang belum disimpan.
 *
 * Harus anak langsung dari formulirnya: elemen `sticky` tidak bisa keluar dari induknya.
 */
export function SaveBar({
  note,
  children,
  className,
}: {
  /** Satu baris di atas tombol, hanya di layar kecil (mis. ada bentrok di bagian atas). */
  note?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Tingginya berubah saat ada keterangan di atas tombol; pesan "Urungkan" memakainya supaya
  // tampil di atas bilah ini, bukan menutupi keterangannya.
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() =>
      root.style.setProperty('--save-bar', `${String(bar.offsetHeight)}px`),
    );
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--save-bar');
    };
  }, []);
  return (
    <div
      ref={ref}
      data-save-bar
      className={cn(
        'z-20 lg:sticky lg:top-10 max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:mt-auto max-lg:border-t max-lg:bg-background max-lg:px-5 max-lg:pt-3 max-lg:pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:max-lg:-mx-10 sm:max-lg:px-10',
        className,
      )}
    >
      {note ? <div className="mb-3 lg:hidden">{note}</div> : null}
      {/* Tombol terakhir, yang menyimpan, memakai sisa lebarnya. */}
      <div className="flex flex-wrap gap-3 max-sm:[&>:last-child]:flex-1">{children}</div>
    </div>
  );
}

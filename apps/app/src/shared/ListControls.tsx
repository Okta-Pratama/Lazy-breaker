import { cn } from '@lazy-breaker/ui';
import { ArrowDownUp, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Baris kontrol daftar (cari + urutkan) yang ringkas: satu baris, tanpa label besar,
 * supaya isi halaman langsung terlihat di layar HP. Nama aksesibel tetap ada lewat aria-label.
 */
export function ListToolbar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex items-center gap-2', className)}>{children}</div>;
}

export function SearchField({
  label,
  placeholder,
  value,
  onChange,
  className,
  autoFocus,
}: {
  label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** Untuk layar yang dibuka memang untuk mencari: papan ketik HP langsung muncul. */
  autoFocus?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className={cn('relative min-w-0 flex-1', className)}>
      <Search
        aria-hidden="true"
        strokeWidth={1.75}
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={placeholder ?? label}
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-11 w-full rounded-md border border-input bg-card pl-9 text-base sm:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 [&::-webkit-search-cancel-button]:hidden',
          // Ruang tombol hapus hanya saat tombolnya ada, supaya contoh isiannya tidak terpotong.
          value ? 'pr-10' : 'pr-2',
        )}
      />
      {value ? (
        <button
          type="button"
          aria-label={t('common.clearSearch')}
          onClick={() => onChange('')}
          className="absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </button>
      ) : null}
    </div>
  );
}

export function SortSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    // Di HP hanya ikon (pilihan tetap terbuka lewat pemilih bawaan) agar kolom cari tidak terpotong.
    <div className="relative shrink-0">
      <ArrowDownUp
        aria-hidden="true"
        strokeWidth={1.75}
        className="pointer-events-none absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 text-muted-foreground sm:left-3 sm:translate-x-0"
      />
      <select
        data-icon-only
        aria-label={label}
        value={value}
        onChange={(e) => {
          const next = options.find((o) => o.value === e.target.value);
          if (next) onChange(next.value);
        }}
        className="h-11 w-11 rounded-md border border-input bg-card text-sm text-transparent focus-visible:outline-none focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 sm:w-auto sm:pl-9 sm:text-foreground [&>option]:text-foreground"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

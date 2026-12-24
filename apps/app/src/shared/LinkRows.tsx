import { ChevronRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { BackState } from './use-back-to';

export interface LinkRowItem {
  to: string;
  icon: LucideIcon;
  title: ReactNode;
  note?: ReactNode;
}

/** Sekelompok tautan ke halaman lain: judul kecil, lalu satu baris per halaman. */
export function LinkRows({
  id,
  title,
  back,
  items,
}: {
  id: string;
  title: string;
  /** Halaman ini, supaya Kembali di tujuannya pulang ke sini. */
  back: string;
  items: readonly LinkRowItem[];
}) {
  const state: BackState = { back };
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="mb-2 text-sm text-muted-foreground">
        {title}
      </h2>
      <ul className="divide-y overflow-hidden rounded-lg border bg-card">
        {items.map(({ to, icon: Icon, title: name, note }) => (
          <li key={to}>
            <Link
              to={to}
              state={state}
              className="flex min-h-[68px] items-center gap-3.5 px-5 py-3.5 transition-colors duration-150 outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium wrap-break-word">{name}</span>
                {note ? (
                  <span className="mt-0.5 block text-sm wrap-break-word text-muted-foreground">
                    {note}
                  </span>
                ) : null}
              </span>
              <ChevronRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
                strokeWidth={1.75}
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

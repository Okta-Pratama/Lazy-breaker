import { cn, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { RowArrow } from './RowArrow';
import type { BackState } from './use-back-to';

interface RowContent {
  /** Untuk daftar pilihan halaman; baris di dalam satu bagian Pengaturan tanpa ikon. */
  icon?: LucideIcon;
  /** Gambar kecil sebagai ganti ikon, mis. bagian Pengaturan di HP. */
  picture?: ReactNode;
  title: ReactNode;
  note?: ReactNode;
}

export interface LinkRowItem extends RowContent {
  to: string;
}

const ROW = 'relative flex items-center gap-4 py-4 lg:py-3';
/** Lebih rapat, supaya semua bagian Pengaturan terlihat di satu layar HP. */
const TIGHT = 'py-2';
const TITLE = 'block max-w-full text-left leading-snug font-medium wrap-break-word';

function RowBody({
  icon: Icon,
  picture,
  note,
  children,
}: Omit<RowContent, 'title'> & { children: ReactNode }) {
  return (
    <>
      {Icon ? <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} /> : null}
      {picture ? <div className="w-15 shrink-0">{picture}</div> : null}
      <div className="min-w-0 flex-1">
        {children}
        {note ? (
          <p className="mt-0.5 text-sm wrap-break-word text-muted-foreground">{note}</p>
        ) : null}
      </div>
    </>
  );
}

/** Baris yang membuka halaman lain: ikon, nama, dan keadaannya. Taruh di `<ul className="divide-y">`. */
export function LinkRow({
  to,
  back,
  title,
  tight = false,
  ...row
}: LinkRowItem & { back: BackState; tight?: boolean }) {
  return (
    <li className={cn(ROW, tight && TIGHT)}>
      <RowBody {...row}>
        <Link to={to} state={back} className={cn(TITLE, ROW_LINK_CLASS)}>
          {title}
        </Link>
      </RowBody>
      <RowArrow />
    </li>
  );
}

/** Baris yang sama, tetapi membuka lembar atau dialog di halaman ini. */
export function ActionRow({
  title,
  onClick,
  disabled,
  chevron = true,
  ...row
}: RowContent & { onClick: () => void; disabled?: boolean; chevron?: boolean }) {
  return (
    <li className={ROW}>
      <RowBody {...row}>
        <button
          type="button"
          disabled={disabled}
          onClick={onClick}
          className={cn(TITLE, ROW_LINK_CLASS, 'disabled:opacity-50')}
        >
          {title}
        </button>
      </RowBody>
      {chevron ? <RowArrow /> : null}
    </li>
  );
}

/** Sekelompok tautan ke halaman lain: judul, lalu satu baris per halaman. */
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
  return (
    <Section id={id} title={title}>
      <ul className="divide-y border-t">
        {items.map((item) => (
          <LinkRow key={item.to} {...item} back={{ back }} />
        ))}
      </ul>
    </Section>
  );
}

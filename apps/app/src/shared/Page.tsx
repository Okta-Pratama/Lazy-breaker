import { Badge, Button, cn, EmptyState } from '@lazy-breaker/ui';
import { ArrowLeft, Construction, MonitorSmartphone, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Capabilities } from '@lazy-breaker/platform';
import { Link } from 'react-router';
import { isAndroidOnly } from './is-android-only';
import type { BackState } from './use-back-to';
import { useDocumentTitle } from './use-document-title';

/** Lebar & jarak halaman yang sama di semua layar utama. */
// PC: memakai lebar layar (maks. 1280px, sidebar kini hanya selebar ikon) dengan jarak lega, bukan
// kolom sempit ala HP (About #155, #164).
export const PAGE_CLASS = 'mx-auto w-full max-w-[1280px] px-5 py-6 sm:px-10 sm:py-10 lg:px-14';

export interface PageHeaderProps {
  title: ReactNode;
  /** Bagian yang sedang dibuka, di samping judul. Hanya di layar bersidebar; di HP ada baris tab. */
  section?: string;
  /** Baris kecil di atas judul, mis. tanggal. */
  above?: ReactNode;
  /** Satu kalimat penjelas di bawah judul. */
  description?: ReactNode;
  /** Nama di tab peramban, bila `title` bukan teks biasa. */
  documentTitle?: string;
  /** Sub-halaman: tombol kembali ke halaman induk. */
  backTo?: string;
  /** Dibawa tombol kembali, bila halaman induknya sendiri punya asal yang harus diingat. */
  backState?: BackState | undefined;
  /** Tombol aksi di kanan judul (turun ke baris baru di layar sempit). */
  actions?: ReactNode;
  /** Aksinya hanya ikon: sebaris dengan judul, dan judul panjang yang turun baris. */
  compact?: boolean;
}

/**
 * Header halaman yang seragam: (kembali) + judul + penjelas, aksi di kanan. Judul selalu rata dengan
 * isi di bawahnya (T25): di PC panah kembali menggantung di tepi halaman, di HP tepinya terlalu
 * sempit sehingga panah punya baris sendiri di atas judul, bersama tombol aksi.
 */
export function PageHeader({
  title,
  section,
  above,
  description,
  documentTitle,
  backTo,
  backState,
  actions,
  compact = false,
}: PageHeaderProps) {
  const { t } = useTranslation();
  const name = documentTitle ?? (typeof title === 'string' ? title : undefined);
  useDocumentTitle(name && section ? `${section}, ${name}` : name);
  return (
    <header
      className={cn(
        'relative flex justify-between gap-4',
        // Dibalik: aksi yang tidak muat naik ke atas judul, tetap di pojok kanan tempatnya biasa.
        compact ? 'flex-wrap-reverse' : 'flex-wrap',
        // Di PC panahnya sebaris dengan judul, jadi judulnya tidak boleh turun mengikuti tombol aksi.
        description ? 'items-start' : backTo ? 'items-center lg:items-start' : 'items-center',
      )}
    >
      {backTo ? (
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="-ml-3 lg:absolute lg:-top-1 lg:-left-12 lg:ml-0"
        >
          <Link to={backTo} state={backState} aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
      ) : null}
      <div
        className={cn(
          'max-w-full min-w-0',
          // Selebar kata terpanjangnya: huruf besar memindahkan aksinya, bukan memenggal judulnya.
          compact && 'flex-[1_1_min-content]',
          backTo && 'max-lg:order-1 max-lg:-mt-3 max-lg:w-full',
        )}
      >
        {above ? <p className="mb-1 text-sm text-muted-foreground">{above}</p> : null}
        {/* `7.2vw`: huruf yang dibesarkan pengguna berhenti membesar sebelum judul satu kata panjang
            ("Perkembangan") keluar dari layar HP atau terpenggal. Tidak pernah di bawah 24 px. */}
        <div className="flex flex-wrap items-center gap-x-3">
          <h1 className="min-w-0 text-[min(1.5rem,max(24px,7.2vw))] leading-[1.2] font-semibold tracking-tight text-balance wrap-break-word">
            {title}
          </h1>
          {section ? (
            <p className="text-lg leading-[1.2] text-muted-foreground max-sm:hidden">{section}</p>
          ) : null}
        </div>
        {description ? (
          <p className="mt-1 max-w-[70ch] text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div
          className={cn(
            'flex max-w-full items-center gap-2 sm:gap-4',
            compact ? 'ml-auto shrink-0 self-end' : 'flex-wrap',
          )}
        >
          {actions}
        </div>
      ) : null}
    </header>
  );
}

/** Kerangka halaman biasa: header seragam + isi. */
export function Page({ children, ...header }: PageHeaderProps & { children: ReactNode }) {
  return (
    <div className={PAGE_CLASS}>
      <PageHeader {...header} />
      <div className="mt-6">{children}</div>
    </div>
  );
}

/**
 * Keadaan kosong untuk fitur yang belum dibangun. Tombol aksinya dinonaktifkan dan diberi
 * keterangan fase, supaya pengguna tahu ini disengaja, bukan rusak.
 */
export function ComingSoon({
  icon,
  title,
  description,
  actionLabel,
  phase,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel: string;
  phase: number;
}) {
  const { t } = useTranslation();
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={{ label: actionLabel, disabled: true }}
    >
      <Badge variant="secondary">{t('common.comingInPhase', { phase })}</Badge>
    </EmptyState>
  );
}

/** Sub-halaman (detail, wizard, dll.) yang belum dibangun. */
export function SubPage({ title, phase }: { title: string; phase: number }) {
  const { t } = useTranslation();
  return (
    <Page title={title}>
      <EmptyState
        icon={Construction}
        title={t('placeholder.title')}
        description={t('placeholder.description', { phase })}
      />
    </Page>
  );
}

/** Halaman layar penuh (Reader, Editor whiteboard): tanpa navigasi, dengan tombol kembali. */
export function FullscreenPage({
  title,
  backTo,
  phase,
}: {
  title: string;
  backTo: string;
  phase: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-2 border-b px-2 py-1 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <Button asChild variant="ghost" size="icon">
          <Link to={backTo} aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="truncate text-2xl font-semibold">{title}</h1>
      </header>
      <div className="flex flex-1 items-center justify-center">
        <EmptyState
          icon={Construction}
          title={t('placeholder.title')}
          description={t('placeholder.description', { phase })}
        />
      </div>
    </div>
  );
}

/**
 * Fitur yang butuh akses perangkat, dibuka di platform yang tidak mendukungnya (09 §7).
 * Pesannya menyebut di mana fitur itu ADA, supaya pengguna tidak memasang aplikasi yang salah.
 */
export function UnsupportedOnPlatform({
  feature,
  capability,
}: {
  feature: string;
  capability: keyof Capabilities;
}) {
  const { t } = useTranslation();
  const androidOnly = isAndroidOnly(capability);
  return (
    <EmptyState
      icon={MonitorSmartphone}
      title={t(androidOnly ? 'unsupported.androidTitle' : 'unsupported.title')}
      description={t(androidOnly ? 'unsupported.androidDescription' : 'unsupported.description', {
        feature,
      })}
    />
  );
}

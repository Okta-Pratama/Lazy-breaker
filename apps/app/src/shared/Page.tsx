import { Badge, Button, EmptyState } from '@lazy-breaker/ui';
import { ArrowLeft, Construction, MonitorSmartphone, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Capabilities } from '@lazy-breaker/platform';
import { Link } from 'react-router';
import { isAndroidOnly } from './is-android-only';

/** Kerangka halaman biasa: satu judul (h1) + isi. */
export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <div className="mt-4">{children}</div>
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
        <h1 className="truncate text-base font-semibold">{title}</h1>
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

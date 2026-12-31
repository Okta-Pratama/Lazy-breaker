import { Button, cn } from '@lazy-breaker/ui';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useIsAppAdmin } from '@/app/data/use-app-admin';
import { PAGE_CLASS, PageHeader } from './Page';
import { PictureHead } from './PictureHead';
import { SectionPicture } from './SectionPicture';
import {
  ADMIN_SETTINGS,
  SETTINGS_GROUPS,
  SETTINGS_ICONS,
  settingsPath,
  useWideSettings,
  type SettingsSection,
} from './settings-sections';
import { useBackState } from './use-back-to';

/**
 * Satu bagian Pengaturan. Di PC daftar bagiannya menetap di kiri, jadi berpindah cukup satu klik;
 * di HP bagiannya halaman sendiri dengan tombol kembali ke daftarnya.
 */
export function SettingsPage({
  section,
  title,
  description,
  status,
  head,
  children,
}: {
  section: SettingsSection;
  /** Halaman di dalam bagian itu, mis. izin HP di dalam Umum. */
  title?: string;
  description?: string;
  /** Pilihan yang sedang berlaku, di bawah nama bagiannya. */
  status?: string | undefined;
  /** Pengganti kepala bergambar, mis. foto dan nama seseorang. */
  head?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const wide = useWideSettings();
  const isAdmin = useIsAppAdmin();
  const origin = useBackState();
  const name = title ?? t(`settings.sections.${section}`);
  // Selalu ada isinya, supaya kepalanya tidak bergeser saat pilihannya selesai dimuat.
  const note = description ?? status ?? '\u00a0';
  const parent = title ? settingsPath(section) : '/settings';

  if (!wide) {
    return (
      <div className={PAGE_CLASS}>
        <PageHeader
          title={name}
          description={note}
          picture={<SectionPicture section={section} />}
          ownHead={head !== undefined}
          backTo={origin?.back ?? parent}
          backState={origin?.origin}
        />
        {head}
        <div className="mt-6 flex flex-col gap-10">{children}</div>
      </div>
    );
  }
  // Dari bagian lain cukup lewat daftarnya; panah kembali hanya bila dibuka dari luar Pengaturan.
  const outside = origin && !origin.back.startsWith('/settings') ? origin : undefined;
  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        title={t('settings.title')}
        documentTitle={`${name}, ${t('settings.title')}`}
        {...(outside ? { backTo: outside.back, backState: outside.origin } : {})}
      />
      <div className="mt-6 grid grid-cols-[14.75rem_minmax(0,52rem)] items-start gap-16">
        <nav
          aria-label={t('settings.sections.label')}
          className="sticky top-6 -ml-3.5 max-h-[calc(100dvh-3rem)] divide-y overflow-y-auto"
        >
          {(isAdmin ? [...SETTINGS_GROUPS, ADMIN_SETTINGS] : SETTINGS_GROUPS).map((group) => (
            <ul key={group[0]} className="flex flex-col gap-0.5 py-3 first:pt-0 last:pb-0">
              {group === ADMIN_SETTINGS ? (
                <li className="px-3.5 pb-1.5 text-sm text-muted-foreground">
                  {t('settings.sections.adminOnly')}
                </li>
              ) : null}
              {group.map((key) => {
                const Icon = SETTINGS_ICONS[key];
                const current = key === section;
                return (
                  <li key={key}>
                    <Link
                      to={settingsPath(key)}
                      aria-current={current ? 'page' : undefined}
                      className={cn(
                        'flex min-h-11 items-center gap-3.5 rounded-md px-3.5 py-2 text-[0.9375rem] leading-snug outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                        current
                          ? 'bg-secondary font-medium text-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                      {t(`settings.sections.${key}`)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ))}
        </nav>
        <div className="flex min-w-0 flex-col gap-10">
          <div>
            {title ? (
              <Button asChild variant="ghost" size="icon" className="-ml-3">
                <Link to={parent} aria-label={t('common.back')}>
                  <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
                </Link>
              </Button>
            ) : null}
            {head ?? (
              <PictureHead
                as="h2"
                title={name}
                description={note}
                picture={<SectionPicture section={section} />}
              />
            )}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

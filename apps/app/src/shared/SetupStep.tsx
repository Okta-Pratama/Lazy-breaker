import { Button } from '@lazy-breaker/ui';
import { Check, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** "Akses penggunaan sudah diizinkan.", di atas langkah berikutnya yang terbuka sendiri. */
export function GivenNote({ name }: { name: string | null | undefined }) {
  const { t } = useTranslation();
  if (!name) return null;
  return (
    <p role="status" className="flex items-start gap-2 text-sm text-muted-foreground">
      <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {t('steps.given', { name })}
    </p>
  );
}

/** Satu langkah pemasangan: judul, penjelasan, lalu tombolnya; yang utama lebih dulu. */
export function SetupStep({
  icon: Icon,
  title,
  given,
  children,
  footer,
}: {
  icon: LucideIcon;
  title: string;
  /** Izin yang baru saja diberikan di langkah sebelumnya. */
  given?: string | null;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <section aria-labelledby="setup-title" className="flex max-w-xl flex-col gap-6">
      <GivenNote name={given} />
      <div className="flex flex-col gap-4">
        <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
        <h2 id="setup-title" className="text-base font-semibold text-balance">
          {title}
        </h2>
        <div className="flex flex-col gap-4 text-sm leading-relaxed">{children}</div>
      </div>
      <div className="flex flex-wrap gap-3 max-sm:[&>:first-child]:flex-1">{footer}</div>
    </section>
  );
}

/**
 * Penjelasan sebelum sebuah izin Android (CLAUDE §9). Begitu izinnya diberikan, langkah berikutnya
 * terbuka sendiri; bila pengguna kembali tanpa mengizinkan, disebutkan apa yang harus dicari.
 */
export function PermissionStep({
  icon,
  title,
  given,
  children,
  granted,
  reading,
  dialog = false,
  optional = false,
  onOpen,
  onNext,
  extra,
}: {
  icon: LucideIcon;
  title: string;
  given?: string | null;
  children: ReactNode;
  granted: boolean;
  /** Hasil baca izin yang terakhir; berganti setiap kali izinnya selesai dibaca ulang. */
  reading: object;
  /** Android menampilkan jendela kecil, bukan layar pengaturan. */
  dialog?: boolean;
  /** Boleh dilewati. */
  optional?: boolean;
  onOpen: () => void;
  onNext: () => void;
  /** Tombol tambahan di sebelah tombol utama. */
  extra?: ReactNode;
}) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState<object | null>(null);
  const refused = opened !== null && opened !== reading && !granted;

  // Hanya saat izinnya baru saja diberikan; langkah yang dibuka lagi dengan tombol kembali tetap diam.
  const before = useRef(granted);
  useEffect(() => {
    const was = before.current;
    before.current = granted;
    if (granted && !was) onNext();
  }, [granted, onNext]);

  return (
    <SetupStep
      icon={icon}
      title={title}
      given={given}
      footer={
        granted ? (
          <Button size="lg" onClick={onNext}>
            {t('steps.next')}
          </Button>
        ) : (
          <>
            <Button
              size="lg"
              onClick={() => {
                setOpened(reading);
                onOpen();
              }}
            >
              {t(dialog ? 'steps.allow' : 'steps.open')}
            </Button>
            {extra}
            {optional ? (
              <Button size="lg" variant="ghost" onClick={onNext}>
                {t('steps.later')}
              </Button>
            ) : null}
          </>
        )
      }
    >
      {children}
      {granted ? (
        <p role="status" className="font-medium">
          {t('steps.granted')}
        </p>
      ) : refused ? (
        <p role="alert" className="font-medium text-destructive">
          {t(dialog ? 'steps.refusedDialog' : 'steps.refused')}
        </p>
      ) : (
        <p className="text-muted-foreground">
          {t(dialog ? 'steps.howDialog' : 'steps.howSettings')}
        </p>
      )}
    </SetupStep>
  );
}

import { BookOpen, Clock3, Pause, Square, Timer } from 'lucide-react';
import { useTranslation } from 'react-i18next';

/**
 * Cuplikan layar "Hari Ini" yang digambar dengan HTML (bukan screenshot), jadi selalu
 * mengikuti tema dan bahasa aplikasi. Isinya contoh, bukan data pengguna.
 */
export function PhonePreview() {
  const { t } = useTranslation();
  const progress = 75;
  return (
    <div
      role="img"
      aria-label={t('landing.preview.label')}
      className="relative mx-auto w-[17rem] rounded-[2.5rem] border-[6px] border-foreground/10 bg-background p-3 shadow-2xl shadow-primary/10 sm:w-[18.5rem]"
    >
      <div aria-hidden="true" className="flex flex-col gap-3">
        <div className="mx-auto h-1.5 w-16 rounded-full bg-foreground/15" />
        <div className="px-1">
          <p className="text-[11px] text-muted-foreground">{t('landing.preview.date')}</p>
          <p className="text-lg font-bold">{t('landing.preview.title')}</p>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-primary-foreground">
          <span className="size-2 animate-pulse rounded-full bg-primary-foreground motion-reduce:animate-none" />
          <span className="text-sm font-semibold">{t('landing.preview.activity')}</span>
          <span className="ml-auto font-mono text-sm tabular-nums">00:23:11</span>
          <Pause className="size-4" strokeWidth={2} />
          <Square className="size-3.5" strokeWidth={2} />
        </div>

        <div className="rounded-xl border bg-card p-3">
          <div className="flex items-baseline justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              {t('landing.preview.target')}
            </p>
            <p className="text-xs font-semibold">
              <span className="text-base font-bold">90</span> / 120 {t('landing.preview.minutes')}
            </p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">{t('landing.preview.relax')}</p>
        </div>

        <ul className="flex flex-col gap-2">
          {(
            [
              { icon: Clock3, key: 'prayer', time: '15.12' },
              { icon: BookOpen, key: 'reading', time: '16.00' },
              { icon: Timer, key: 'focus', time: '19.30' },
            ] as const
          ).map(({ icon: Icon, key, time }) => (
            <li key={key} className="flex items-center gap-2.5 rounded-xl border bg-card px-3 py-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-secondary">
                <Icon className="size-3.5 text-primary" strokeWidth={2} />
              </span>
              <span className="text-xs font-medium">{t(`landing.preview.items.${key}`)}</span>
              <span className="ml-auto text-[11px] tabular-nums text-muted-foreground">{time}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

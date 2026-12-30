import { Button } from '@lazy-breaker/ui';
import {
  CalendarPlus,
  ChevronRight,
  MapPin,
  Timer,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { BackState } from '@/shared/use-back-to';
import type { GettingStartedGuide } from '../lib/use-getting-started';

const BACK: BackState = { back: '/' };
const ICONS: Record<GettingStartedGuide['steps'][number]['key'], LucideIcon> = {
  schedule: CalendarPlus,
  focus: Timer,
  finance: Wallet,
  prayer: MapPin,
};

/**
 * "Mulai di sini" untuk pengguna baru (About #154): langkah pertama yang belum dikerjakan. Yang
 * sudah selesai tidak ditulis lagi, supaya panduannya menyusut dan tidak mendorong isi hari ini.
 */
export function GettingStarted({ guide }: { guide: GettingStartedGuide }) {
  const { t } = useTranslation();
  const { steps, fresh, done, total, dismiss } = guide;
  return (
    <section aria-labelledby="getting-started-title" className="rounded-lg border bg-card p-6 pb-2">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2
            id="getting-started-title"
            className="text-base leading-snug font-semibold tracking-tight"
          >
            {t('today.gettingStarted.title')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {fresh
              ? t('today.gettingStarted.intro')
              : t('today.gettingStarted.progress', { done, total })}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="-mt-2 -mr-2"
          aria-label={t('today.gettingStarted.dismiss')}
          onClick={dismiss}
        >
          <X aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      <ul className="mt-2 divide-y">
        {steps.map(({ key, to }) => {
          const Icon = ICONS[key];
          return (
            <li key={key}>
              <Link
                to={to}
                state={BACK}
                className="group flex items-center gap-4 rounded-md py-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="leading-snug font-medium group-hover:underline">
                    {t(`today.gettingStarted.steps.${key}.title`)}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {t(`today.gettingStarted.steps.${key}.body`)}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-[18px] shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

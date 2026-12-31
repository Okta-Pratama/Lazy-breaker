import type { AssistantRest } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import {
  AlarmClock,
  CalendarDays,
  ChevronRight,
  SquareCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { RobotPicture, type RobotPose } from '@/shared/pictures/RobotPicture';
import type { BackState } from '@/shared/use-back-to';
import type { Abilities } from '../lib/use-assistant';
import { MoreQuota } from './MoreQuota';

const MONEY_EXAMPLES: readonly { key: string; icon: LucideIcon | null }[] = [
  { key: 'lunch', icon: null },
  { key: 'salary', icon: null },
  { key: 'rent', icon: null },
];
const PLAN_EXAMPLES: readonly { key: string; icon: LucideIcon }[] = [
  { key: 'report', icon: SquareCheck },
  { key: 'class', icon: CalendarDays },
  { key: 'wake', icon: AlarmClock },
  { key: 'lunch', icon: Wallet },
];
const BACK: BackState = { back: '/assistant' };

/** Gambar robot di garis tanah, lalu judul dan satu kalimat. */
function Scene({
  pose,
  title,
  body,
  children,
}: {
  pose: RobotPose;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div>
      {/* Di PC robotnya sudah berdiri di kepala halaman. */}
      <div className="border-b-[3px] border-art-leaf lg:hidden">
        <RobotPicture pose={pose} className="-mb-px mx-auto w-56" />
      </div>
      <h2 className="mt-5 text-2xl leading-[1.2] font-semibold tracking-tight text-balance lg:mt-3">
        {title}
      </h2>
      <p className="mt-1.5 mb-5 max-w-[60ch] text-pretty text-muted-foreground">{body}</p>
      {children}
    </div>
  );
}

/** Percakapan kosong: contoh yang bisa langsung diketuk. */
export function Welcome({ can, onExample }: { can: Abilities; onExample: (text: string) => void }) {
  const { t } = useTranslation();
  const examples = can.plans
    ? PLAN_EXAMPLES.filter(({ key }) => can.money || key !== 'lunch')
    : MONEY_EXAMPLES;
  return (
    <Scene
      pose="receipt"
      title={t('assistant.welcome.title')}
      body={t(can.plans ? 'assistant.welcome.bodyPlans' : 'assistant.welcome.body')}
    >
      <ul className="divide-y border-y lg:max-w-xl">
        {examples.map(({ key, icon: Icon }) => {
          const example = t(`assistant.welcome.examples.${key}`);
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => onExample(example)}
                className="flex min-h-12 w-full items-center gap-3.5 py-3 text-left outline-none hover:text-sky focus-visible:ring-2 focus-visible:ring-ring"
              >
                {Icon ? (
                  <Icon
                    aria-hidden="true"
                    className="size-5 shrink-0 text-sky"
                    strokeWidth={1.75}
                  />
                ) : null}
                <span className="min-w-0 flex-1">{example}</span>
                <ChevronRight
                  aria-hidden="true"
                  className="size-[18px] shrink-0 text-muted-foreground"
                  strokeWidth={1.75}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </Scene>
  );
}

/** Keuangan belum disiapkan: belum ada pos untuk menyimpan catatannya. */
export function NeedsFinance() {
  const { t } = useTranslation();
  return (
    <Scene
      pose="receipt"
      title={t('assistant.needsFinance.title')}
      body={t('assistant.needsFinance.body')}
    >
      <Button asChild>
        <Link to="/finance">{t('assistant.needsFinance.action')}</Link>
      </Button>
    </Scene>
  );
}

/** Jatah habis atau Asisten sedang dimatikan; formulir biasa tetap jalan. */
export function Resting({
  reason,
  example,
  withForm,
}: {
  reason: AssistantRest;
  example: string;
  /** Hanya untuk uang: tawarkan formulirnya. */
  withForm: boolean;
}) {
  const { t } = useTranslation();
  const spent = reason === 'messages' || reason === 'photos';
  return (
    <Scene
      pose="sleep"
      title={t(`assistant.rest.${reason}.title`)}
      body={t(`assistant.rest.${reason}.body`, { example })}
    >
      {withForm ? (
        <Button asChild variant="outline">
          <Link to="/finance/expense/new" state={BACK}>
            {t('finance.expense.title')}
          </Link>
        </Button>
      ) : null}
      {spent ? <MoreQuota className={withForm ? 'mt-7' : ''} /> : null}
    </Scene>
  );
}

import type { AssistantRest } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { RobotPicture, type RobotPose } from '@/shared/pictures/RobotPicture';
import type { BackState } from '@/shared/use-back-to';

const EXAMPLES = ['lunch', 'salary', 'rent'] as const;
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

/** Percakapan kosong: tiga contoh yang bisa langsung diketuk. */
export function Welcome({ onExample }: { onExample: (text: string) => void }) {
  const { t } = useTranslation();
  return (
    <Scene pose="receipt" title={t('assistant.welcome.title')} body={t('assistant.welcome.body')}>
      <ul className="divide-y border-y lg:max-w-xl">
        {EXAMPLES.map((key) => {
          const example = t(`assistant.welcome.examples.${key}`);
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => onExample(example)}
                className="flex min-h-12 w-full items-center justify-between gap-4 py-3 text-left outline-none hover:text-sky focus-visible:ring-2 focus-visible:ring-ring"
              >
                {example}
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
export function Resting({ reason }: { reason: AssistantRest }) {
  const { t } = useTranslation();
  return (
    <Scene
      pose="sleep"
      title={t(`assistant.rest.${reason}.title`)}
      body={t(`assistant.rest.${reason}.body`)}
    >
      <Button asChild variant="outline">
        <Link to="/finance/expense/new" state={BACK}>
          {t('finance.expense.title')}
        </Link>
      </Button>
    </Scene>
  );
}

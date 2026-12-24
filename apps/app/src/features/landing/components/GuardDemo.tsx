import { defaultUserSettings } from '@lazy-breaker/core';
import { Button } from '@lazy-breaker/ui';
import { useEffect, useReducer, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Ruler } from '@/shared/Ruler';
import {
  canOpen,
  demoRules,
  demoTicks,
  stepDemo,
  type DemoAction,
  type DemoState,
  type DemoTick,
} from '../lib/guard-demo';

const RULES = demoRules(defaultUserSettings().guard);
const APP = 'Instagram';
const FOCUS_MS_PER_MINUTE = 70;

const TICK_COLOR: Record<DemoTick, string> = {
  on: 'bg-tick',
  off: 'bg-tick-off',
  earned: 'bg-sky',
  cut: 'bg-destructive',
  none: 'bg-transparent',
};

/** Jeda antardetak, atau null bila tidak ada yang berjalan. */
function speed(state: DemoState): number | null {
  if (state.step === 'waiting') return state.passed < RULES.waitSeconds ? 1000 : null;
  return state.step === 'focusing' ? FOCUS_MS_PER_MINUTE : null;
}

/**
 * Layar blokir yang bisa dicoba. Tulisan dan aturannya diambil dari Lazy Guard yang asli, termasuk
 * menunggu 30 detik sungguhan: repotnya memang di situ.
 */
export function GuardDemo() {
  const { t } = useTranslation();
  const [state, act] = useReducer(
    (current: DemoState, action: DemoAction) => stepDemo(current, action, RULES),
    { step: 'blocked' },
  );
  const { step } = state;
  const interval = speed(state);
  useEffect(() => {
    if (interval === null) return;
    const id = window.setInterval(() => act('tick'), interval);
    return () => window.clearInterval(id);
  }, [interval]);

  // Tombol yang baru ditekan hilang bersama langkahnya, jadi fokus keyboard dipindah ke judul.
  const heading = useRef<HTMLHeadingElement>(null);
  const seen = useRef(step);
  useEffect(() => {
    if (seen.current === step) return;
    seen.current = step;
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  const passed = 'passed' in state ? state.passed : 0;
  const left = RULES.waitSeconds - passed;
  const values = {
    base: RULES.baseMinutes,
    focus: RULES.focusMinutes,
    reward: RULES.rewardMinutes,
    wait: RULES.waitSeconds,
    grant: RULES.grantMinutes,
    cost: RULES.costMinutes,
    passed,
  };
  const copy = {
    blocked: {
      title: t('guard.block.title.quota_exhausted'),
      body: t('guard.block.minimized', { app: APP }),
    },
    waiting: {
      title: t('guard.block.emergency'),
      body:
        left > 0
          ? t('guard.block.emergencyWait', { count: left })
          : t('guard.block.emergencyReady'),
    },
    opened: {
      title: t('landing.demo.opened.title', values),
      body: t('landing.demo.opened.body', values),
    },
    focusing: {
      title: t('landing.demo.focusing.title', values),
      body: t('landing.demo.focusing.body'),
    },
    earned: { title: t('landing.demo.earned.title', values), body: t('landing.demo.earned.body') },
  }[step];

  return (
    <div
      role="group"
      aria-label={t('landing.demo.label')}
      className="flex min-h-[27rem] flex-col sm:min-h-[21rem]"
    >
      <h4
        ref={heading}
        tabIndex={-1}
        className="text-[1.625rem] leading-tight font-bold text-balance outline-none lg:text-[2rem]"
      >
        {copy.title}
      </h4>
      <p className="mt-2 min-h-[3em] text-muted-foreground tabular-nums lg:min-h-0">{copy.body}</p>
      <p role="status" className="sr-only">
        {step === 'waiting' && left === 0 ? t('guard.block.emergencyReady') : null}
      </p>

      <div className="mt-6">
        <Ruler
          ticks={demoTicks(state, RULES).map((kind, i) => ({
            // Tiap kesepuluh lebih tinggi, supaya jumlahnya bisa dihitung sekali lihat.
            height: i % 10 === 0 ? 60 : 40,
            className: TICK_COLOR[kind],
          }))}
        />
        <div className="mt-3 flex flex-wrap justify-between gap-x-6 text-sm text-muted-foreground tabular-nums">
          <span>{t(`landing.demo.${step}.count`, values)}</span>
          <span>{t(step === 'waiting' ? 'landing.demo.perSecond' : 'landing.demo.perMinute')}</span>
        </div>
      </div>

      <div className="mt-auto pt-6">
        {step === 'blocked' ? (
          <div className="flex flex-wrap gap-4">
            <Button size="lg" onClick={() => act('focus')}>
              {t('guard.block.focus', { minutes: RULES.focusMinutes })}
            </Button>
            <Button size="lg" variant="outline" onClick={() => act('emergency')}>
              {t('guard.block.emergency')}
            </Button>
          </div>
        ) : null}
        {state.step === 'waiting' ? (
          <>
            <label className="flex min-h-11 items-start gap-3 text-[15px] leading-snug">
              <input
                type="checkbox"
                className="mt-0.5 size-4"
                checked={state.agreed}
                onChange={() => act('agree')}
              />
              {t('guard.block.emergencyCommit', { count: RULES.grantMinutes })}
            </label>
            <div className="mt-4 flex flex-wrap gap-4">
              <Button
                size="lg"
                variant="outline"
                className="h-auto min-h-12 shrink py-2 whitespace-normal"
                disabled={!canOpen(state, RULES)}
                onClick={() => act('open')}
              >
                {t('guard.block.emergencyConfirm')}
              </Button>
              <Button size="lg" onClick={() => act('focus')}>
                {t('landing.demo.focusInstead')}
              </Button>
            </div>
          </>
        ) : null}
        {step === 'opened' || step === 'earned' ? (
          <Button size="lg" variant="outline" onClick={() => act('again')}>
            {t('landing.demo.again')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

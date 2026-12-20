import type { BlockScreen } from '@lazy-breaker/platform';
import { Button } from '@lazy-breaker/ui';
import { ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  blockMessage,
  blockPrimary,
  blockTitle,
  secondsUntil,
  TEST_CLOSE_SECONDS,
  TEST_REASON,
} from '../lib/block';

export interface BlockScreenActions {
  close(): void;
  openRoute(route: string): void;
  /** `true` bila Akses Darurat diberikan. */
  emergencyUnlock(): Promise<boolean>;
}

/** Hitung mundur per detik; `null` bila tidak ada tenggat. */
function useCountdown(until: string | null, now: () => number): number | null {
  const [nowMs, setNowMs] = useState(now);
  useEffect(() => {
    if (!until) return;
    const id = window.setInterval(() => setNowMs(now()), 1000);
    return () => window.clearInterval(id);
  }, [until, now]);
  return secondsUntil(until, nowMs);
}

function EmergencyPanel({
  screen,
  onUnlock,
}: {
  screen: BlockScreen;
  onUnlock: () => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [waitLeft, setWaitLeft] = useState(screen.waitSeconds);
  const [committed, setCommitted] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (waitLeft <= 0) return;
    const id = window.setTimeout(() => setWaitLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [waitLeft]);

  return (
    <div className="flex w-full flex-col gap-3 rounded-lg border border-border bg-card p-4 text-left">
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {waitLeft > 0
          ? t('guard.block.emergencyWait', { count: waitLeft })
          : t('guard.block.emergencyReady')}
      </p>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-primary"
          checked={committed}
          onChange={(e) => setCommitted(e.target.checked)}
        />
        <span>{t('guard.block.emergencyCommit', { count: screen.grantMinutes })}</span>
      </label>
      <Button
        variant="outline"
        disabled={waitLeft > 0 || !committed || busy || exhausted}
        onClick={() => {
          setBusy(true);
          void onUnlock()
            .then((granted) => setExhausted(!granted))
            .finally(() => setBusy(false));
        }}
      >
        {t('guard.block.emergencyConfirm')}
      </Button>
      {exhausted ? (
        <p role="alert" className="text-sm text-destructive">
          {t('guard.block.emergencyExhausted')}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Layar blokir Windows (04 §4.4): tampilan sama dengan BlockActivity Android. Pemanggil memberi
 * `key` per aplikasi+alasan, sehingga panel darurat tertutup lagi saat layar berganti.
 */
export function BlockScreenView({
  screen,
  actions,
  now = Date.now,
}: {
  screen: BlockScreen;
  actions: BlockScreenActions;
  now?: () => number;
}) {
  const { t } = useTranslation();
  const [emergencyOpen, setEmergencyOpen] = useState(false);
  const killLeft = useCountdown(screen.killAt, now);
  const primary = blockPrimary(t, screen);
  const isTest = screen.reason === TEST_REASON;

  useEffect(() => {
    if (!isTest) return;
    const id = window.setTimeout(() => actions.close(), TEST_CLOSE_SECONDS * 1000);
    return () => window.clearTimeout(id);
  }, [isTest, actions, screen]);

  return (
    <main
      aria-label={t('guard.block.label')}
      className="flex min-h-dvh items-center justify-center bg-background p-6"
    >
      <div className="flex w-full max-w-md flex-col items-center gap-5 text-center">
        <ShieldAlert aria-hidden="true" className="size-14 text-primary" />
        <h1 className="text-2xl font-semibold">{blockTitle(t, screen)}</h1>
        <p className="text-muted-foreground">{blockMessage(t, screen)}</p>
        <p className="text-sm text-muted-foreground">
          {t('guard.block.minimized', { app: screen.appName })}
        </p>
        {killLeft !== null ? (
          <p role="alert" className="font-medium text-destructive">
            {t('guard.block.kill', { app: screen.appName, count: killLeft })}
          </p>
        ) : null}
        <div className="flex w-full flex-col gap-2">
          {primary?.kind === 'route' ? (
            <Button onClick={() => actions.openRoute(primary.route)}>{primary.label}</Button>
          ) : null}
          {primary?.kind === 'done' ? (
            <Button onClick={() => actions.close()}>{primary.label}</Button>
          ) : null}
          {!isTest ? (
            <Button variant="ghost" onClick={() => actions.close()}>
              {t('guard.block.back')}
            </Button>
          ) : null}
          {screen.emergencyAllowed && !emergencyOpen ? (
            <Button variant="outline" onClick={() => setEmergencyOpen(true)}>
              {t('guard.block.emergency')}
            </Button>
          ) : null}
        </div>
        {screen.emergencyAllowed && emergencyOpen ? (
          <EmergencyPanel screen={screen} onUnlock={() => actions.emergencyUnlock()} />
        ) : null}
      </div>
    </main>
  );
}

import {
  coachPeriod,
  nextCoachReport,
  type CoachSettings,
  type DayOptions,
} from '@lazy-breaker/core';
import { Button, ConfirmDialog, Section } from '@lazy-breaker/ui';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useNow } from '@/features/productivity';
import { formatDay, formatWallClock } from '@/features/schedule';
import { useOnline } from '@/shared/use-online';
import { useUndoStore } from '@/shared/undo-store';
import type { BackState } from '@/shared/use-back-to';

type Problem = 'disabled' | 'offline' | 'error';

/** Kapan laporan berikutnya dibuat, dan tombol membuatnya sekarang selama belum ada. */
export function NextReport({
  settings,
  options,
  reported,
}: {
  settings: CoachSettings;
  options: DayOptions;
  /** `period_start` laporan yang sudah ada. */
  reported: readonly string[];
}) {
  const { t, i18n } = useTranslation();
  const { coach, engine } = useData();
  const online = useOnline();
  const now = useNow();
  const show = useUndoStore((s) => s.show);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  if (!settings.enabled) {
    const back: BackState = { back: '/coach' };
    return (
      <Section id="coach-next" title={t('coach.next.title')}>
        <p className="border-t pt-3 text-sm text-muted-foreground">
          {t('coach.next.off')}{' '}
          <Link
            to="/settings/coach"
            state={back}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {t('coach.next.turnOn')}
          </Link>
        </p>
      </Section>
    );
  }

  const period = coachPeriod(now, options);
  const partial = period.days.length < 7;
  const day = formatDay(nextCoachReport(settings, now, options, reported), i18n.language, 'long');
  const time = formatWallClock(settings.weeklyTime, i18n.language);

  const generate = async () => {
    setBusy(true);
    setProblem(null);
    const result = await coach.requestWeeklyReport();
    if (result.kind === 'created' || result.kind === 'exists') {
      // Laporan dibuat di server; tarik lewat sync agar muncul di perangkat.
      await engine.syncNow();
      show({ message: t('coach.next.ready') });
    } else {
      setProblem(result.kind);
    }
    setBusy(false);
  };

  return (
    <Section id="coach-next" title={t('coach.next.title')}>
      <p className="border-t pt-3 text-sm text-muted-foreground">
        {t('coach.next.when', { day, time })}
      </p>
      {reported.includes(period.start) ? null : (
        <Button
          variant="outline"
          className="mt-4"
          disabled={busy || !online}
          onClick={() => (partial ? setConfirming(true) : void generate())}
        >
          {busy ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
          {t(busy ? 'coach.next.busy' : 'coach.next.now')}
        </Button>
      )}
      {problem || !online ? (
        <p role={problem ? 'alert' : undefined} className="mt-2 text-sm text-muted-foreground">
          {t(`coach.next.problem.${problem ?? 'offline'}`)}
        </p>
      ) : null}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t('coach.next.confirmTitle')}
        description={t('coach.next.confirmBody', { count: period.days.length })}
        confirmLabel={t('coach.next.now')}
        cancelLabel={t('coach.next.wait')}
        onConfirm={() => void generate()}
      />
    </Section>
  );
}

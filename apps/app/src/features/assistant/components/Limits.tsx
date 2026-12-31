import { LIMIT_RANGES, type AssistantLimits, type AssistantSummary } from '@lazy-breaker/core';
import { Button, ListRow, Switch } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { Bar } from '@/shared/Bar';
import { SUMMARY_KEY } from '../lib/summary-key';

const MICROS = 1_000_000;

/** Sepersejuta dolar → "$0,31"; bilangan bulat tanpa sen ("$5"). */
function formatDollars(micros: number, locale: string): string {
  const value = micros / MICROS;
  const digits = Number.isInteger(value) ? 0 : 2;
  const text = value.toLocaleString(locale === 'en' ? 'en-US' : 'id-ID', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `$${text}`;
}

/** Pemakaian bulan ini dan batas yang bisa diubah admin. */
export function Limits({ summary }: { summary: AssistantSummary }) {
  const { t, i18n } = useTranslation();
  const { assistant } = useData();
  const queryClient = useQueryClient();
  const [limits, setLimits] = useState<AssistantLimits>(summary.limits);
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const { month } = summary;
  const money = (micros: number) => formatDollars(micros, i18n.language);
  const budget = summary.limits.monthlyBudgetMicros;
  const left = Math.max(0, budget - month.costMicros);
  const change = (patch: Partial<AssistantLimits>) => {
    setState('idle');
    setLimits((old) => ({ ...old, ...patch }));
  };
  const changed = (Object.keys(limits) as (keyof AssistantLimits)[]).some(
    (key) => limits[key] !== summary.limits[key],
  );
  const save = async () => {
    setState('busy');
    try {
      await assistant.saveLimits(limits);
      await queryClient.invalidateQueries({ queryKey: ['assistant-status'] });
      await queryClient.invalidateQueries({ queryKey: SUMMARY_KEY });
      setState('idle');
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <section aria-labelledby="assistant-spent">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <h3 id="assistant-spent" className="text-sm text-muted-foreground">
              {t('assistant.limits.spent')}
            </h3>
            <p className="text-[2.625rem] leading-[1.15] font-semibold tracking-tight tabular-nums">
              {money(month.costMicros)}
            </p>
          </div>
          <p className="text-sm text-muted-foreground sm:text-right">
            {t('assistant.limits.counts', {
              photos: t('assistant.limits.photoCount', { count: month.photos }),
              messages: t('assistant.limits.messageCount', { count: month.messages }),
            })}
            <br />
            {t('assistant.limits.userCount', { count: month.users })}
          </p>
        </div>
        <Bar part={budget > 0 ? month.costMicros / budget : 1} over={left === 0} />
        <p className="mt-2 text-sm text-muted-foreground">
          {t(left > 0 ? 'assistant.limits.left' : 'assistant.limits.reached', {
            budget: money(budget),
            left: money(left),
          })}
        </p>
      </section>
      <div>
        <ul className="divide-y border-y">
          <ListRow
            align="center"
            title={t('assistant.limits.enabled')}
            note={t('assistant.limits.enabledNote')}
            control={
              <Switch
                aria-label={t('assistant.limits.enabled')}
                checked={limits.enabled}
                onCheckedChange={(enabled) => change({ enabled })}
              />
            }
          />
          <StepRow
            title={t('assistant.limits.photos')}
            note={t('assistant.limits.perDay')}
            value={limits.photosPerDay}
            range={LIMIT_RANGES.photosPerDay}
            onChange={(photosPerDay) => change({ photosPerDay })}
          />
          <StepRow
            title={t('assistant.limits.messages')}
            note={t('assistant.limits.perDay')}
            value={limits.messagesPerDay}
            range={LIMIT_RANGES.messagesPerDay}
            onChange={(messagesPerDay) => change({ messagesPerDay })}
          />
          <StepRow
            title={t('assistant.limits.budget')}
            note={t('assistant.limits.budgetNote')}
            value={limits.monthlyBudgetMicros / MICROS}
            text={money(limits.monthlyBudgetMicros)}
            range={LIMIT_RANGES.monthlyBudget}
            onChange={(dollars) => change({ monthlyBudgetMicros: dollars * MICROS })}
          />
        </ul>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <p className="max-w-[48ch] flex-[1_1_16rem] text-sm text-muted-foreground">
            {t('assistant.limits.privacy')}
          </p>
          <Button
            className="max-sm:w-full"
            disabled={!changed || state === 'busy'}
            onClick={() => void save()}
          >
            {t('finance.save')}
          </Button>
        </div>
        {state === 'failed' ? (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {t('assistant.limits.saveFailed')}
          </p>
        ) : null}
      </div>
    </>
  );
}

/** Angka dengan tombol kurang dan tambah. */
function StepRow({
  title,
  note,
  value,
  text,
  range,
  onChange,
}: {
  title: string;
  note: string;
  value: number;
  text?: string;
  range: { min: number; max: number; step: number };
  onChange: (value: number) => void;
}) {
  const { t } = useTranslation();
  const shown = text ?? String(value);
  const step = (by: number) =>
    onChange(Math.min(range.max, Math.max(range.min, value + by * range.step)));
  return (
    <ListRow
      align="center"
      title={title}
      note={note}
      control={
        <div
          role="group"
          aria-label={title}
          className="flex shrink-0 items-center rounded-md border border-input"
        >
          <Button
            variant="ghost"
            size="icon"
            className="text-sky"
            disabled={value <= range.min}
            aria-label={t('assistant.limits.less', { name: title })}
            onClick={() => step(-1)}
          >
            <Minus aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <output className="min-w-10 text-center font-semibold tabular-nums">{shown}</output>
          <Button
            variant="ghost"
            size="icon"
            className="text-sky"
            disabled={value >= range.max}
            aria-label={t('assistant.limits.more', { name: title })}
            onClick={() => step(1)}
          >
            <Plus aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
      }
    />
  );
}

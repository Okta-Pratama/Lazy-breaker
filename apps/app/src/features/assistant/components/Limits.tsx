import {
  ASSISTANT_ACCESS,
  LIMIT_RANGES,
  type AssistantLimits,
  type AssistantSummary,
} from '@lazy-breaker/core';
import { Button, cn, ListRow, ROW_LINK_CLASS, Section } from '@lazy-breaker/ui';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { Bar } from '@/shared/Bar';
import { ChoiceGroup } from '@/shared/ChoiceGroup';
import { ProfilePhoto } from '@/shared/ProfilePhoto';
import { RowArrow } from '@/shared/RowArrow';
import { StepRow } from '@/shared/StepRow';
import type { BackState } from '@/shared/use-back-to';
import { SUMMARY_KEY } from '../lib/summary-key';

const MICROS = 1_000_000;
const BACK: BackState = { back: '/settings/limits' };
const ABILITIES = [
  ['money', 'moneyAccess'],
  ['plans', 'plansAccess'],
] as const;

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
      <Section id="assistant-access" title={t('assistant.limits.accessTitle')}>
        <ul className="divide-y border-t">
          {ABILITIES.map(([key, field]) => (
            <ListRow
              key={key}
              align="center"
              title={t(`assistant.limits.${key}.title`)}
              note={t(`assistant.limits.${key}.note`)}
              // Tiga pilihannya tidak muat di sebelah namanya di HP.
              className="max-sm:[&>div:last-child]:ml-0 max-sm:[&>div:last-child]:w-full max-sm:[&>div:last-child>fieldset]:w-full"
              control={
                <ChoiceGroup
                  variant="tabs"
                  name={`assistant-${key}`}
                  legend={t(`assistant.limits.${key}.title`)}
                  options={ASSISTANT_ACCESS.map((value) => ({
                    value,
                    label: t(`assistant.limits.access.${value}`),
                  }))}
                  value={limits[field]}
                  onChange={(value) => change({ [field]: value })}
                />
              }
            />
          ))}
        </ul>
      </Section>
      <Section id="assistant-limits" title={t('assistant.limits.limitsTitle')}>
        <ul className="divide-y border-y">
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
      </Section>
      <Section
        id="assistant-people"
        title={t('assistant.limits.peopleTitle')}
        action={
          <Button asChild variant="link" size="link" className="text-sky">
            <Link to="/settings/users" state={BACK}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              {t('assistant.limits.pickPerson')}
            </Link>
          </Button>
        }
      >
        {summary.people.length > 0 ? (
          <ul className="divide-y border-y">
            {summary.people.map((person) => (
              <li key={person.id} className="relative flex items-center gap-3.5 py-3">
                <ProfilePhoto path={null} name={person.name} className="size-10 text-sm" />
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/settings/users/${person.id}`}
                    state={BACK}
                    className={cn('leading-snug font-medium wrap-anywhere', ROW_LINK_CLASS)}
                  >
                    {person.name}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {t('assistant.limits.personQuota', {
                      photos: t('assistant.limits.photoCount', { count: person.photosPerDay }),
                      messages: t('assistant.limits.messageCount', {
                        count: person.messagesPerDay,
                      }),
                    })}
                  </p>
                </div>
                <RowArrow />
              </li>
            ))}
          </ul>
        ) : null}
        <p className={cn('text-sm text-muted-foreground', summary.people.length > 0 && 'mt-3')}>
          {t(summary.people.length > 0 ? 'assistant.limits.others' : 'assistant.limits.nobody')}
        </p>
      </Section>
    </>
  );
}

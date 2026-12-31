import { assistantRest, messagesLeft, photosLeft } from '@lazy-breaker/core';
import { Button, Skeleton } from '@lazy-breaker/ui';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useMoneyDrafts } from '@/features/finance';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { RobotPicture } from '@/shared/pictures/RobotPicture';
import { useBackTo } from '@/shared/use-back-to';
import { useDocumentTitle } from '@/shared/use-document-title';
import { useMediaQuery } from '@/shared/use-media-query';
import { useAssistantSettings } from '../lib/settings';
import { useAssistant, useAssistantStatus } from '../lib/use-assistant';
import { usePlans } from '../lib/use-plans';
import { Composer } from './Composer';
import { QuotaPanel } from './QuotaPanel';
import { Thread } from './Thread';
import { NeedsFinance, Resting, Welcome } from './Welcome';

/** Tinggi layar tanpa menu bawah, supaya kolom tulisnya selalu di tepi bawah. */
const FRAME = `${PAGE_CLASS} flex min-h-[calc(100dvh-4.75rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col max-sm:pt-3 max-sm:pb-0 sm:min-h-dvh sm:pb-0`;

/** Percakapan, kolom tulis di tepi bawah, dan sisa jatah di kanan. */
export function Conversation() {
  const { t, i18n } = useTranslation();
  const money = useMoneyDrafts(i18n.language);
  const plans = usePlans();
  const settings = useAssistantSettings();
  const status = useAssistantStatus();
  // Tanpa internet jatahnya tidak diketahui, tetapi kalimat singkat tetap dibaca di perangkat.
  const can = {
    money: money?.ready === true && status?.money !== false,
    plans: settings?.plans === true && status?.plans !== false,
  };
  const { entries, thinking, send, retry, patchDraft, patchPlans, canPhoto } = useAssistant(
    can,
    money,
    plans,
    status,
  );
  const wide = useMediaQuery('(min-width: 1024px)');
  const example = t(can.plans ? 'assistant.example.plans' : 'assistant.example.money');
  const out = status ? assistantRest(status) : null;
  // Foto yang habis tidak menghalangi tugas, jadwal, dan alarm: tombol fotonya saja yang mati.
  const rest = can.plans && out === 'photos' ? null : out;
  const waiting =
    thinking ||
    entries.some((e) => (e.kind === 'draft' || e.kind === 'plans') && e.state === 'open');
  const ask = (text: string, photo: string | null) => void send(text, photo);
  const usable = can.plans || money?.ready === true;

  let body: ReactNode = <Skeleton className="h-40 w-full" />;
  if (money && plans && !usable) body = <NeedsFinance />;
  else if (money && plans) {
    body = (
      <>
        {entries.length === 0 && !rest ? (
          <Welcome can={can} onExample={(text) => ask(text, null)} />
        ) : null}
        {entries.length > 0 ? (
          <Thread
            entries={entries}
            thinking={thinking}
            money={money}
            plans={plans}
            example={example}
            onPatch={patchDraft}
            onPatchPlans={patchPlans}
            onAnswer={(text, label) => void send(text, null, label)}
            onRetry={(text, photo) => void retry(text, photo)}
          />
        ) : null}
        {/* Menunggu rancangannya dijawab dulu, supaya tidak mendorongnya keluar layar. */}
        {rest && !waiting ? (
          <div className={entries.length > 0 ? 'mt-8' : ''}>
            <Resting reason={rest} example={example} withForm={!can.plans} />
          </div>
        ) : null}
      </>
    );
  }
  const left = status && (can.plans ? messagesLeft(status) : photosLeft(status));

  return (
    <div className={FRAME}>
      {wide ? (
        <PageHeader
          title={t('assistant.title')}
          description={t('assistant.subtitle')}
          picture={<RobotPicture pose={rest && !waiting ? 'sleep' : 'receipt'} />}
        />
      ) : (
        <PhoneHeader
          note={
            left === undefined
              ? ''
              : left > 0
                ? t(can.plans ? 'assistant.messagesLeft' : 'assistant.photosLeft', { count: left })
                : t(can.plans ? 'assistant.noMessages' : 'assistant.noPhotos')
          }
        />
      )}
      <div className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-16 pt-4 lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:pt-8">
        <div className="flex min-w-0 flex-col">
          <div className="pb-8">{body}</div>
          {usable && plans ? (
            // Margin negatif: menutup celah kecil sampai menu bawah, supaya percakapan tidak
            // mengintip di bawah kolom tulis.
            <div className="sticky bottom-[calc(3.8rem+env(safe-area-inset-bottom))] z-10 mt-auto -mb-[0.95rem] bg-background pt-2 pb-[0.95rem] sm:bottom-0 sm:mb-0 sm:pb-6">
              <Composer
                busy={thinking}
                canPhoto={canPhoto}
                wide={wide}
                plans={can.plans}
                onSend={ask}
              />
            </div>
          ) : null}
        </div>
        <QuotaPanel status={status} can={can} example={example} />
      </div>
    </div>
  );
}

/** Satu baris saja di HP, supaya percakapannya dapat tempat. */
function PhoneHeader({ note }: { note: string }) {
  const { t } = useTranslation();
  const backTo = useBackTo('/');
  useDocumentTitle(t('assistant.title'));
  return (
    <header className="flex min-h-11 flex-wrap items-center gap-x-1">
      <Button asChild variant="ghost" size="icon" className="-ml-3">
        <Link to={backTo} aria-label={t('common.back')}>
          <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
        </Link>
      </Button>
      <h1 className="min-w-0 flex-1 text-xl font-semibold tracking-tight">
        {t('assistant.title')}
      </h1>
      <p className="text-sm text-muted-foreground">{note}</p>
    </header>
  );
}

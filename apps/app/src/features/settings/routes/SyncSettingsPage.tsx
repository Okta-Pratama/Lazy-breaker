import { useLiveRows } from '@lazy-breaker/db';
import { Button, ListRow, Section } from '@lazy-breaker/ui';
import { useTranslation } from 'react-i18next';
import { useData } from '@/app/data/data-context';
import { Page } from '@/shared/Page';
import { ExportSection } from '../components/ExportSection';
import { RejectedChanges } from '../components/RejectedChanges';
import { readRejected } from '../lib/rejected';
import { useSaveState } from '../lib/use-save-state';

/** Pengaturan › Data: sudah tersimpan di akun atau belum, yang ditolak, dan salinannya. */
export function Component() {
  const { t } = useTranslation();
  const { db, engine } = useData();
  const { state, when, pending, busy } = useSaveState();
  const rejected = useLiveRows(() => readRejected(db), [db]) ?? [];

  const note =
    state === 'saved'
      ? t('sync.notes.saved', { when })
      : state === 'waiting' && pending === 0
        ? t('sync.notes.waitingEmpty')
        : t(`sync.notes.${state}`, { count: pending });

  return (
    <Page title={t('sync.title')} backTo="/settings">
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2 lg:gap-x-14">
        <div className="flex min-w-0 flex-col gap-10">
          <Section id="data-state" title={t('sync.stateTitle')}>
            <ul className="border-t">
              <ListRow
                align="center"
                title={<span aria-live="polite">{t(`sync.state.${state}`)}</span>}
                note={note}
                trailing={
                  state === 'waiting' ? null : (
                    <Button variant="outline" disabled={busy} onClick={() => void engine.syncNow()}>
                      {t('sync.syncNow')}
                    </Button>
                  )
                }
              />
            </ul>
          </Section>
          {rejected.length > 0 ? <RejectedChanges items={rejected} /> : null}
        </div>
        <ExportSection />
      </div>
    </Page>
  );
}

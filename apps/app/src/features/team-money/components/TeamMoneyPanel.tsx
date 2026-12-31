import { formatDay, formatRupiah } from '@/features/finance';
import { useMemberNames, type MySpace } from '@/features/spaces';
import {
  can,
  entryProjectId,
  localTimeOf,
  teamMoneyToCsv,
  type ProjectMoney,
} from '@lazy-breaker/core';
import {
  Button,
  cn,
  EmptyState,
  ListRow,
  Panel,
  ROW_LINK_CLASS,
  Section,
  Skeleton,
} from '@lazy-breaker/ui';
import { Download, Plus, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useData } from '@/app/data/data-context';
import { useProfile } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { Fold } from '@/shared/Fold';
import { useUndoStore } from '@/shared/undo-store';
import { useMediaQuery } from '@/shared/use-media-query';
import { useTeamMoney, type Entry, type Project } from '../lib/use-team-money';
import { EntrySheet } from './EntrySheet';
import { ProjectSheet } from './ProjectSheet';

const PAGE = 50;
type Filter = { of: 'all' } | { of: 'general' } | { of: 'project'; id: string };

/**
 * Bagian Keuangan di halaman tim (About #251): sisa uang tim, tiap project, dan catatannya. Hanya
 * catatan; keuangan pribadi anggota tidak pernah dibaca dari sini.
 */
export function TeamMoneyPanel({
  mine,
  actions,
}: {
  mine: MySpace;
  /** Tempat tombolnya di PC, di kepala halaman. */
  actions: HTMLElement | null;
}) {
  const { t, i18n } = useTranslation();
  const { session, receipts } = useData();
  const platform = usePlatform();
  const show = useUndoStore((s) => s.show);
  const wide = useMediaQuery('(min-width: 1024px)');
  const spaceId = mine.space.id;
  const data = useTeamMoney(spaceId);
  const nameOf = useMemberNames(spaceId);
  const timeZone = useProfile()?.timezone ?? 'Asia/Jakarta';
  const [picked, setPicked] = useState<Filter>({ of: 'all' });
  const [entry, setEntry] = useState<Entry | 'new' | null>(null);
  const [project, setProject] = useState<Project | 'new' | null>(null);
  const [limit, setLimit] = useState(PAGE);
  if (!data) return <Skeleton className="h-48 w-full" aria-busy="true" />;

  const manager = can(mine.role, 'manage_money');
  const canRecord = can(mine.role, 'add_deposit');
  const today = localTimeOf(new Date(), timeZone).day;
  const current =
    picked.of === 'project' ? data.projects.find((p) => p.project.id === picked.id) : undefined;
  // Project yang sedang dibuka bisa saja baru dihapus anggota lain.
  const filter: Filter = picked.of === 'project' && !current ? { of: 'all' } : picked;
  const projectOf = (e: Entry) => entryProjectId(e, data.allProjects);
  const entries = data.entries.filter(
    (e) => filter.of === 'all' || projectOf(e) === (filter.of === 'project' ? filter.id : null),
  );
  const projectName = (id: string | null) =>
    data.projects.find((p) => p.project.id === id)?.project.name ?? t('teamMoney.general');
  const title =
    current?.project.name ?? t(`teamMoney.${filter.of === 'general' ? 'general' : 'all'}`);
  const sum = current ?? (filter.of === 'general' ? data.general : data.total);
  const choose = (next: Filter) => {
    setPicked(next);
    setLimit(PAGE);
  };

  const saveCsv = async () => {
    const h = 'teamMoney.csvHeaders';
    const csv = teamMoneyToCsv(entries, {
      headers: [
        t(`${h}.date`),
        t(`${h}.project`),
        t(`${h}.note`),
        t(`${h}.in`),
        t(`${h}.out`),
        t(`${h}.by`),
      ],
      projectName: (id) => projectName(id),
      memberName: nameOf,
    });
    const name = `${t('teamMoney.csvName')}-${today}.csv`;
    try {
      const result = await platform.fileExport.save({
        name,
        mimeType: 'text/csv',
        data: new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      });
      if (result === 'saved') show({ message: t('undo.saved', { name }) });
    } catch (error) {
      console.error('Catatan uang tim gagal diunduh', error);
      show({ message: t('teamMoney.csvFailed') });
    }
  };
  const openReceipt = async (e: Entry) => {
    if (!e.receipt_path) return;
    try {
      await platform.fileExport.save({
        name: e.receipt_name ?? t('teamMoney.form.receipt'),
        mimeType: e.receipt_type ?? 'application/octet-stream',
        data: await receipts.download(e.receipt_path),
      });
    } catch (error) {
      console.error('Nota gagal dibuka', error);
      show({ message: t('teamMoney.receiptFailed') });
    }
  };

  const buttons = (
    <>
      {data.entries.length > 0 ? (
        <Button variant="outline" onClick={() => void saveCsv()}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          {t('teamMoney.csv')}
        </Button>
      ) : null}
      {canRecord ? (
        <Button onClick={() => setEntry('new')}>
          <Plus aria-hidden="true" strokeWidth={1.75} />
          {t(manager ? 'teamMoney.record' : 'teamMoney.deposit')}
        </Button>
      ) : null}
    </>
  );

  const row = (e: Entry) => {
    const name = e.note ?? t(e.kind === 'in' ? 'teamMoney.in' : 'teamMoney.out');
    const amount = `${e.kind === 'in' ? '+' : '\u2212'}${formatRupiah(e.amount)}`;
    const editable = manager || (canRecord && e.kind === 'in' && e.user_id === session?.userId);
    const card = data.cards.find((c) => c.id === e.card_id);
    return (
      <ListRow
        key={e.id}
        column
        // Judulnya tombol: garis dasarnya baris terakhir, jadi tanggal dan jumlah diratakan ke atas.
        align="start"
        lead={formatDay(e.entry_date, i18n.language, today)}
        className="[&>span:first-child]:w-16 [&>span:first-child]:leading-6"
        title={
          editable ? (
            <button
              type="button"
              aria-label={t('teamMoney.edit', { name, amount })}
              className={cn('text-left wrap-break-word', ROW_LINK_CLASS)}
              onClick={() => setEntry(e)}
            >
              {name}
            </button>
          ) : (
            <span className="wrap-break-word">{name}</span>
          )
        }
        note={
          <>
            {e.user_id === session?.userId
              ? t('teamMoney.byYou')
              : t('teamMoney.by', { name: nameOf(e.user_id) })}
            {filter.of === 'all' ? `, ${projectName(projectOf(e))}` : null}
            {card ? (
              <>
                {', '}
                <Link
                  to={`/spaces/${spaceId}?card=${card.id}`}
                  // Di atas tautan baris yang membentang selebar baris.
                  className="relative z-10 underline underline-offset-2"
                >
                  {card.title}
                </Link>
              </>
            ) : null}
            {/* Di sini, bukan di ujung baris: jumlah uangnya tetap lurus menurun. */}
            {e.receipt_path ? (
              <>
                {', '}
                <button
                  type="button"
                  className="relative z-10 cursor-pointer underline underline-offset-2"
                  aria-label={t('teamMoney.receiptOpen', { name: e.receipt_name ?? name })}
                  onClick={() => void openReceipt(e)}
                >
                  {t('teamMoney.receipt')}
                </button>
              </>
            ) : null}
          </>
        }
        trailing={
          <span
            className={cn(
              'leading-6 font-medium',
              e.kind === 'in' ? 'text-sky' : 'text-foreground',
            )}
          >
            {amount}
          </span>
        }
      />
    );
  };

  const nothing = data.entries.length === 0 && data.projects.length === 0;
  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {wide && actions ? createPortal(buttons, actions) : null}
      {nothing ? (
        <EmptyState
          icon={Wallet}
          title={t('teamMoney.emptyTitle')}
          description={t('teamMoney.emptyBody')}
        >
          {manager ? (
            <Button variant="outline" onClick={() => setProject('new')}>
              {t('teamMoney.addProject')}
            </Button>
          ) : null}
        </EmptyState>
      ) : (
        <Panel
          aria-label={t('teamMoney.left')}
          className="grid grid-cols-2 gap-x-6 gap-y-4 max-sm:p-5 sm:grid-cols-3"
        >
          <Figure label={t('teamMoney.left')} value={data.total.left} main />
          <Figure label={t('teamMoney.in')} value={data.total.in} />
          <Figure label={t('teamMoney.out')} value={data.total.out} />
        </Panel>
      )}
      {wide ? null : <div className="flex flex-wrap gap-3 empty:hidden *:flex-1">{buttons}</div>}

      {nothing ? null : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-10">
          <Section
            id="team-projects"
            title={t('teamMoney.projects')}
            action={
              manager ? (
                <Button variant="link" size="link" onClick={() => setProject('new')}>
                  {t('teamMoney.addProject')}
                </Button>
              ) : null
            }
          >
            {/* Di HP digeser ke samping, supaya catatannya tetap terlihat tanpa menggulir jauh. */}
            <ul className="flex gap-3 max-lg:-mx-5 max-lg:snap-x max-lg:scroll-px-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:pb-2 sm:max-lg:-mx-10 sm:max-lg:scroll-px-10 sm:max-lg:px-10 lg:flex-col">
              <ProjectChoice
                name={t('teamMoney.all')}
                left={data.total.left}
                selected={filter.of === 'all'}
                onSelect={() => choose({ of: 'all' })}
              />
              {data.projects.map((p) => (
                <ProjectChoice
                  key={p.project.id}
                  name={p.project.name}
                  left={p.left}
                  selected={current === p}
                  onSelect={() => choose({ of: 'project', id: p.project.id })}
                >
                  <ProjectUse money={p} />
                </ProjectChoice>
              ))}
              <ProjectChoice
                name={t('teamMoney.general')}
                left={data.general.left}
                selected={filter.of === 'general'}
                onSelect={() => choose({ of: 'general' })}
              >
                <span className="text-xs text-muted-foreground">{t('teamMoney.generalHint')}</span>
              </ProjectChoice>
            </ul>
          </Section>

          <Section
            id="team-entries"
            title={title}
            action={
              current && manager ? (
                <Button
                  variant="link"
                  size="link"
                  aria-label={t('teamMoney.editProject', { name: current.project.name })}
                  onClick={() => setProject(current.project)}
                >
                  {t('teamMoney.change')}
                </Button>
              ) : null
            }
          >
            <p className="text-sm text-muted-foreground tabular-nums">
              {t('teamMoney.flow', { in: formatRupiah(sum.in), out: formatRupiah(sum.out) })}
            </p>
            {entries.length === 0 ? (
              <p className="mt-6 text-sm text-muted-foreground">{t('teamMoney.emptyProject')}</p>
            ) : (
              <ul className="mt-2 divide-y">{entries.slice(0, limit).map(row)}</ul>
            )}
            {entries.length > limit ? (
              <Fold open={false} onToggle={() => setLimit((n) => n + PAGE)}>
                {t('teamMoney.more')}
              </Fold>
            ) : null}
          </Section>
        </div>
      )}

      <EntrySheet
        spaceId={spaceId}
        data={data}
        manager={manager}
        projectId={current?.project.id ?? null}
        today={today}
        shown={entry}
        onClose={() => setEntry(null)}
      />
      <ProjectSheet spaceId={spaceId} shown={project} onClose={() => setProject(null)} />
    </div>
  );
}

function Figure({ label, value, main = false }: { label: string; value: number; main?: boolean }) {
  return (
    <div className={cn('min-w-0', main ? 'max-sm:col-span-2' : 'sm:border-l sm:pl-6')}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-1 font-semibold tracking-tight wrap-break-word tabular-nums',
          main ? 'text-2xl' : 'text-base sm:text-2xl',
        )}
      >
        {formatRupiah(value)}
      </p>
    </div>
  );
}

function ProjectChoice({
  name,
  left,
  selected,
  onSelect,
  children,
}: {
  name: string;
  left: number;
  selected: boolean;
  onSelect: () => void;
  children?: ReactNode;
}) {
  return (
    <li className="flex max-lg:w-64 max-lg:shrink-0 max-lg:snap-start">
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={cn(
          'flex min-h-14 w-full cursor-pointer flex-col justify-center gap-2 max-lg:justify-start rounded-lg border bg-card px-4 py-3 text-left transition-colors outline-none hover:border-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-ring',
          selected && 'border-primary',
        )}
      >
        <span className="flex w-full items-baseline justify-between gap-4 text-sm">
          <span className="min-w-0 font-medium wrap-break-word">{name}</span>
          <span className="shrink-0 tabular-nums">{formatRupiah(left)}</span>
        </span>
        {children}
      </button>
    </li>
  );
}

/** Pemakaian anggaran; tanpa anggaran cukup uang masuk dan keluarnya. */
function ProjectUse({ money }: { money: ProjectMoney<Project> }) {
  const { t } = useTranslation();
  const { budget } = money.project;
  if (budget === null) {
    return (
      <span className="text-xs text-muted-foreground tabular-nums">
        {t('teamMoney.flow', { in: formatRupiah(money.in), out: formatRupiah(money.out) })}
      </span>
    );
  }
  const values = {
    used: formatRupiah(money.out),
    budget: formatRupiah(budget),
    over: formatRupiah(money.over),
  };
  return (
    <>
      <span aria-hidden="true" className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <span
          className={cn('block h-full rounded-full', money.over > 0 ? 'bg-destructive' : 'bg-sky')}
          style={{ width: `${String(Math.min(100, (money.out / budget) * 100))}%` }}
        />
      </span>
      <span
        className={cn(
          'text-xs tabular-nums',
          money.over > 0 ? 'text-destructive' : 'text-muted-foreground',
        )}
      >
        {t(money.over > 0 ? 'teamMoney.over' : 'teamMoney.used', values)}
      </span>
    </>
  );
}

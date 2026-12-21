import { FINISH_OFFER_PERCENT, toLocalDay } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, EmptyState, Skeleton } from '@lazy-breaker/ui';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CloudOff,
  Download,
  HardDriveDownload,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useProfile, useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { useOnline } from '@/shared/use-online';
import { BookCover, ProgressBar } from '../components/BookCover';
import { Stat } from '../components/Stat';
import { loadBookFile } from '../lib/book-file';
import { useBook, useOfflineAvailable } from '../lib/hooks';
import { useReplayPendingProgress } from '../lib/pending-progress';
import { setFinished } from '../lib/progress-store';

function formatBytes(bytes: number, locale: string): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1
    ? `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(mb)} MB`
    : `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(bytes / 1024)} KB`;
}

/** Menit membaca buku ini hari ini dan 7 hari terakhir (statistik lengkap di Fase 4). */
function useReadingMinutes(bookId: string | undefined, timeZone: string) {
  const { db } = useData();
  return useLiveRows(async () => {
    if (!bookId) return { today: 0, week: 0 };
    const now = Date.now();
    const today = toLocalDay(new Date(now), timeZone);
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    let todaySeconds = 0;
    let weekSeconds = 0;
    for (const s of await db.rows('activity_sessions').toArray()) {
      if (s.book_id !== bookId || s.deleted_at !== null || s.active_seconds === null) continue;
      const started = Date.parse(s.started_at);
      if (started >= weekAgo) weekSeconds += s.active_seconds;
      if (toLocalDay(s.started_at, timeZone) === today) todaySeconds += s.active_seconds;
    }
    return { today: Math.round(todaySeconds / 60), week: Math.round(weekSeconds / 60) };
  }, [db, bookId, timeZone]);
}

export function Component() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const data = useBook(id);
  useReplayPendingProgress();
  const profile = useProfile();
  const { session, books } = useData();
  const platform = usePlatform();
  const online = useOnline();
  const progressRepo = useRepository('reading_progress');
  const offline = useOfflineAvailable(id);
  const minutes = useReadingMinutes(id, profile?.timezone ?? 'Asia/Jakarta');
  const [actionFailed, setActionFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);

  if (data === undefined) {
    return (
      <div className="mx-auto flex max-w-3xl gap-6 px-4 py-6" aria-busy="true">
        <Skeleton className="aspect-[2/3] w-32" />
        <div className="flex flex-1 flex-col gap-3">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    );
  }

  const { book, progress } = data;
  if (!book) {
    return (
      <EmptyState
        icon={BookOpen}
        title={t('books.detail.notFound')}
        action={{ label: t('books.detail.backToLibrary'), onClick: () => void navigate('/books') }}
      />
    );
  }

  const percent = progress?.finished_at ? 100 : (progress?.percent ?? 0);
  const started = Boolean(progress?.last_read_at);
  const finishedAt = progress?.finished_at ?? null;

  async function toggleFinished() {
    if (!progressRepo || !session || !book) return;
    setActionFailed(false);
    try {
      await setFinished({
        repo: progressRepo,
        bookId: book.id,
        finished: finishedAt === null,
        deviceId: await currentDeviceId(platform, session.userId, Date.now()),
        nowIso: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Gagal menandai buku', error);
      setActionFailed(true);
    }
  }

  /** File UTUH disimpan ke perangkat, jadi buku terbuka penuh walau offline (About #66). */
  async function download() {
    if (!book) return;
    setDownloading(true);
    setDownloadFailed(false);
    try {
      await loadBookFile(book, {
        storage: books.storage,
        cache: platform.bookFiles,
        now: () => Date.now(),
      });
      const saved = await platform.bookFiles.get(book.id).catch(() => null);
      if (!saved) setDownloadFailed(true);
    } catch (error) {
      console.error('Gagal mengunduh buku', error);
      setDownloadFailed(true);
    } finally {
      setDownloading(false);
      offline.refresh();
    }
  }

  const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' });

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <Button asChild variant="ghost" className="-ml-3 mb-2">
        <Link to="/books">
          <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          {t('books.detail.backToLibrary')}
        </Link>
      </Button>

      <div className="flex flex-col gap-6 sm:flex-row">
        <BookCover
          title={book.title}
          coverPath={book.cover_path}
          className="w-36 shrink-0 self-start"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{book.title}</h1>
            <p className="text-sm text-muted-foreground">
              {book.author ?? t('books.card.noAuthor')}
            </p>
          </div>
          <ProgressBar
            percent={percent}
            label={t('books.card.progress', { percent: Math.round(percent) })}
          />
          <p className="text-sm text-muted-foreground">
            {finishedAt
              ? t('books.detail.finishedOn', { date: dateFormat.format(new Date(finishedAt)) })
              : started
                ? t('books.card.progress', { percent: Math.round(percent) })
                : t('books.card.unread')}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to={`/books/${book.id}/read`}>
                <BookOpen aria-hidden="true" strokeWidth={1.75} />
                {started ? t('books.detail.continue') : t('books.detail.read')}
              </Link>
            </Button>
            <Button
              variant={!finishedAt && percent >= FINISH_OFFER_PERCENT ? 'secondary' : 'outline'}
              onClick={() => void toggleFinished()}
            >
              <CheckCircle2 aria-hidden="true" strokeWidth={1.75} />
              {finishedAt ? t('books.detail.markUnfinished') : t('books.detail.markFinished')}
            </Button>
          </div>
          {actionFailed ? (
            <p role="alert" className="mt-2 text-sm font-medium text-destructive">
              {t('books.detail.actionFailed')}
            </p>
          ) : null}
        </div>
      </div>

      <section aria-labelledby="book-stats" className="mt-8 grid grid-cols-2 gap-3">
        <h2 id="book-stats" className="col-span-2 text-sm font-semibold">
          {t('books.detail.stats.title')}
        </h2>
        <Stat
          label={t('books.detail.stats.today')}
          value={t('books.detail.stats.minutes', { count: minutes?.today ?? 0 })}
        />
        <Stat
          label={t('books.detail.stats.week')}
          value={t('books.detail.stats.minutes', { count: minutes?.week ?? 0 })}
        />
      </section>

      <section aria-labelledby="book-info" className="mt-8">
        <h2 id="book-info" className="mb-2 text-sm font-semibold">
          {t('books.detail.info.title')}
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-muted-foreground">{t('books.detail.info.format')}</dt>
          <dd>{book.format.toUpperCase()}</dd>
          {book.total_pages ? (
            <>
              <dt className="text-muted-foreground">{t('books.detail.info.pages')}</dt>
              <dd>{book.total_pages}</dd>
            </>
          ) : null}
          <dt className="text-muted-foreground">{t('books.detail.info.source')}</dt>
          <dd>{t(`books.detail.source.${book.source}`)}</dd>
          {book.file_size_bytes ? (
            <>
              <dt className="text-muted-foreground">{t('books.detail.info.size')}</dt>
              <dd>{formatBytes(book.file_size_bytes, i18n.language)}</dd>
            </>
          ) : null}
        </dl>
      </section>

      <section className="mt-8 flex flex-col gap-3 rounded-lg border p-4">
        {offline.state?.available ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm">
              <HardDriveDownload
                aria-hidden="true"
                className="size-4 text-primary"
                strokeWidth={1.75}
              />
              {t('books.detail.offlineAvailable', {
                size: formatBytes(offline.state.size, i18n.language),
              })}
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                void platform.bookFiles.remove(book.id).then(offline.refresh, offline.refresh)
              }
            >
              {t('books.detail.clearCache')}
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <CloudOff aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t('books.detail.offlineNotAvailable')}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={!online || downloading}
              onClick={() => void download()}
            >
              <Download aria-hidden="true" strokeWidth={1.75} />
              {downloading ? t('books.detail.downloading') : t('books.detail.download')}
            </Button>
          </div>
        )}
        {downloadFailed ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {t('books.detail.downloadFailed')}
          </p>
        ) : null}
      </section>
    </div>
  );
}

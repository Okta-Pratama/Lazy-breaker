import { toLocalDay } from '@lazy-breaker/core';
import { useLiveRows } from '@lazy-breaker/db';
import { Button, EmptyState, ListRow, Skeleton } from '@lazy-breaker/ui';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { useProfile, useRepository } from '@/app/data/hooks';
import { usePlatform } from '@/app/use-platform';
import { formatMinutes } from '@/shared/format-minutes';
import { PAGE_CLASS, PageHeader } from '@/shared/Page';
import { useBackState, type BackState } from '@/shared/use-back-to';
import { useOnline } from '@/shared/use-online';
import { BookPicture } from '@/shared/pictures/BookPicture';
import { BookCover, ProgressBar } from '../components/BookCover';
import { loadBookFile } from '../lib/book-file';
import { useBook, useOfflineAvailable } from '../lib/hooks';
import { useReplayPendingProgress } from '../lib/pending-progress';
import { formatBytes } from '../lib/number-format';
import { setFinished } from '../lib/progress-store';

const LIBRARY = '/focus?view=books';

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
  const origin = useBackState();
  const backTo = origin?.back ?? LIBRARY;
  const [actionFailed, setActionFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);

  if (data === undefined) {
    return (
      <div className={`${PAGE_CLASS} flex gap-6`} aria-busy="true">
        <Skeleton className="aspect-[2/3] w-24" />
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
        description={t('books.detail.notFoundHint')}
        action={{ label: t('books.detail.backToLibrary'), onClick: () => void navigate(LIBRARY) }}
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
  const size = book.file_size_bytes ? formatBytes(book.file_size_bytes, i18n.language) : null;
  const saved = offline.state?.available ? offline.state : null;
  // Dari pembaca, panahnya pulang ke rincian ini, lalu dari sini ke tempat asalnya.
  const here: BackState = { back: `/books/${book.id}`, origin };

  return (
    <div className={PAGE_CLASS}>
      <PageHeader
        picture={<BookPicture />}
        title={book.title}
        description={book.author}
        backTo={backTo}
      />

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-x-14">
        {/* Di HP tombolnya selebar layar di bawah sampul; di PC di sampingnya. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-6 sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-4">
          <BookCover
            title={book.title}
            coverPath={book.cover_path}
            className="w-20 self-start sm:row-span-2 sm:w-36"
          />
          <div className="self-center text-sm text-muted-foreground tabular-nums sm:self-start">
            {finishedAt
              ? t('books.detail.finishedOn', { date: dateFormat.format(new Date(finishedAt)) })
              : started
                ? t('books.card.progress', { percent: Math.round(percent) })
                : t('books.card.unread')}
            {started || finishedAt ? (
              <div className="mt-2 max-w-md">
                <ProgressBar
                  percent={percent}
                  label={t('books.card.progress', { percent: Math.round(percent) })}
                />
              </div>
            ) : null}
          </div>
          <div className="grid gap-2 max-sm:col-span-2 sm:flex sm:flex-wrap sm:content-start">
            <Button asChild size="lg">
              <Link to={`/books/${book.id}/read`} state={here}>
                <BookOpen aria-hidden="true" strokeWidth={1.75} />
                {started ? t('books.detail.continue') : t('books.detail.read')}
              </Link>
            </Button>
            <Button size="lg" variant="outline" onClick={() => void toggleFinished()}>
              <CheckCircle2 aria-hidden="true" strokeWidth={1.75} />
              {finishedAt ? t('books.detail.markUnfinished') : t('books.detail.markFinished')}
            </Button>
            {actionFailed ? (
              <p role="alert" className="w-full text-sm font-medium text-destructive">
                {t('books.detail.actionFailed')}
              </p>
            ) : null}
          </div>
        </div>

        <ul aria-label={t('books.detail.info')} className="divide-y max-lg:border-t">
          {minutes && minutes.week > 0 ? (
            <ListRow
              title={t('books.detail.stats.title')}
              note={t('books.detail.stats.value', {
                today: formatMinutes(minutes.today, t),
                week: formatMinutes(minutes.week, t),
              })}
            />
          ) : null}
          <ListRow
            title={t('books.detail.file')}
            note={[
              book.format.toUpperCase(),
              book.total_pages ? t('books.detail.pages', { count: book.total_pages }) : null,
              size,
            ]
              .filter(Boolean)
              .join(', ')}
          />
          <ListRow
            align="center"
            title={t('books.detail.offline')}
            note={saved ? t('books.detail.offlineReady') : t('books.detail.offlineNotAvailable')}
            trailing={
              saved ? (
                <Button
                  variant="ghost"
                  className="-mr-4"
                  aria-label={t('books.detail.clearCache')}
                  onClick={() =>
                    void platform.bookFiles.remove(book.id).then(offline.refresh, offline.refresh)
                  }
                >
                  {t('books.detail.clear')}
                </Button>
              ) : (
                <Button
                  variant="outline"
                  disabled={!online || downloading}
                  onClick={() => void download()}
                >
                  {downloading ? t('books.detail.downloading') : t('books.detail.download')}
                </Button>
              )
            }
          >
            {downloadFailed ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {t('books.detail.downloadFailed')}
              </p>
            ) : null}
          </ListRow>
        </ul>
      </div>
    </div>
  );
}

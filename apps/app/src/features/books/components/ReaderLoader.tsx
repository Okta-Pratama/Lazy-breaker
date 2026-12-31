import {
  locationPage,
  parseLocation,
  resolveResume,
  type OwnPosition,
  type RowOf,
} from '@lazy-breaker/core';
import { Button, EmptyState } from '@lazy-breaker/ui';
import { ArrowLeft, BookOpen, CloudOff, Loader2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useData } from '@/app/data/data-context';
import { currentDeviceId } from '@/app/data/device';
import { usePlatform } from '@/app/use-platform';
import { useBackTo } from '@/shared/use-back-to';
import { BookFileError, loadBookFile, type BookFileErrorCode } from '../lib/book-file';
import { type BookData } from '../lib/hooks';
import { readOwnPosition, type ResumeOffer } from '../lib/progress-store';

// pdf.js (±1 MB) dan foliate-js dimuat hanya saat membuka buku dengan format itu.
const PdfReader = lazy(() => import('./PdfReader'));
const EpubReader = lazy(() => import('./EpubReader'));

type FileState =
  | { status: 'loading' }
  | { status: 'ready'; blob: Blob }
  | { status: 'error'; code: BookFileErrorCode };

interface StartPosition {
  /** Lokasi awal (`page:N` / CFI); null = awal buku. */
  location: string | null;
  offer: ResumeOffer | null;
}

/** Posisi awal dari perangkat ini + tawaran posisi perangkat lain yang lebih jauh. */
async function resolveStart(input: {
  bookId: string;
  progress: RowOf<'reading_progress'> | null;
  own: () => Promise<OwnPosition | null>;
  thisDevice: () => Promise<string>;
  deviceName: (id: string) => Promise<string | null>;
}): Promise<StartPosition> {
  const { progress } = input;
  const decision = resolveResume({
    synced: progress
      ? { location: progress.location, percent: progress.percent, deviceId: progress.device_id }
      : null,
    own: await input.own(),
    thisDeviceId: await input.thisDevice(),
  });
  const start = decision.start;
  const offer = decision.offer;
  if (!offer?.location || offer.location === start) return { location: start, offer: null };
  // PDF: posisi lain di halaman yang sama bukan tawaran.
  const startPage = locationPage(parseLocation(start));
  if (startPage !== null && startPage === locationPage(parseLocation(offer.location))) {
    return { location: start, offer: null };
  }
  const deviceName = offer.deviceId ? await input.deviceName(offer.deviceId) : null;
  return {
    location: start,
    offer: { location: offer.location, percent: offer.percent, deviceName },
  };
}

export function FullscreenMessage({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const backTo = useBackTo('/focus?view=books');
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center gap-2 border-b px-2 py-1 pt-[max(0.25rem,env(safe-area-inset-top))]">
        <Button asChild variant="ghost" size="icon">
          <Link to={backTo} aria-label={t('common.back')}>
            <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
          </Link>
        </Button>
        <h1 className="sr-only">{t('books.readerTitle')}</h1>
      </header>
      <div className="flex flex-1 items-center justify-center">{children}</div>
    </div>
  );
}

export function ReaderLoading() {
  const { t } = useTranslation();
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <Loader2 aria-hidden="true" className="size-8 animate-spin text-primary" />
      <span className="text-sm text-muted-foreground">{t('books.reader.loading')}</span>
    </div>
  );
}

export function BookNotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <EmptyState
      icon={BookOpen}
      title={t('books.detail.notFound')}
      description={t('books.detail.notFoundHint')}
      action={{
        label: t('books.detail.backToLibrary'),
        onClick: () => void navigate('/focus?view=books'),
      }}
    />
  );
}

export function ReaderLoader({ data, book }: { data: BookData; book: RowOf<'books'> }) {
  const { t } = useTranslation();
  const { books, db, session } = useData();
  const userId = session?.userId;
  const platform = usePlatform();
  const [params] = useSearchParams();
  const [attempt, setAttempt] = useState(0);
  // Hasil disimpan bersama kuncinya: kunci beda (buku lain / coba lagi) = sedang memuat.
  const loadKey = `${book.id}:${String(attempt)}`;
  const [loaded, setLoaded] = useState<{ key: string; file: FileState } | null>(null);
  const file: FileState = loaded?.key === loadKey ? loaded.file : { status: 'loading' };
  const [resolved, setResolved] = useState<StartPosition | null>(null);
  // Baris buku berubah saat metadata diperbarui (mis. jumlah halaman); file tidak perlu dimuat ulang.
  const bookRef = useRef(book);
  useEffect(() => {
    bookRef.current = book;
  }, [book]);

  // File buku: cache perangkat → Storage (folder katalog).
  useEffect(() => {
    let cancelled = false;
    void loadBookFile(bookRef.current, {
      storage: books.storage,
      cache: platform.bookFiles,
      now: Date.now,
    })
      .then((blob): FileState => ({ status: 'ready', blob }))
      .catch((error: unknown): FileState => ({
        status: 'error',
        code: error instanceof BookFileError ? error.code : 'fetch-failed',
      }))
      .then((result) => {
        if (!cancelled) setLoaded({ key: loadKey, file: result });
      });
    return () => {
      cancelled = true;
    };
  }, [loadKey, books.storage, platform.bookFiles]);

  // Posisi awal: ?page= (PDF) / ?loc= (CFI EPUB) menang; jika tidak, posisi perangkat ini
  // + tawaran dari perangkat lain.
  const requestedLocation = requestedStart(params);
  const progressRef = useRef(data.progress);
  useEffect(() => {
    progressRef.current = data.progress;
  }, [data.progress]);

  useEffect(() => {
    if (requestedLocation !== null || !userId) return;
    let cancelled = false;
    void resolveStart({
      bookId: book.id,
      progress: progressRef.current,
      own: () => readOwnPosition(db.kv, book.id),
      thisDevice: () => currentDeviceId(platform, userId, Date.now()),
      deviceName: async (id) => (await db.rows('devices').get(id))?.name ?? null,
    })
      .catch((): StartPosition => ({ location: null, offer: null }))
      .then((position) => {
        if (!cancelled) setResolved(position);
      });
    return () => {
      cancelled = true;
    };
  }, [requestedLocation, userId, db, platform, book.id]);

  const start: StartPosition | null =
    requestedLocation !== null ? { location: requestedLocation, offer: null } : resolved;

  if (file.status === 'error') {
    return (
      <FullscreenMessage>
        <EmptyState
          icon={CloudOff}
          title={t(`books.reader.errors.${file.code}`)}
          action={{
            label: t('books.reader.errors.retry'),
            onClick: () => setAttempt((n) => n + 1),
          }}
        />
      </FullscreenMessage>
    );
  }
  if (file.status === 'loading' || !start) return <ReaderLoading />;

  const props = {
    book,
    file: file.blob,
    annotations: data.annotations,
    progress: data.progress,
    offer: start.offer,
  };
  return (
    <Suspense fallback={<ReaderLoading />}>
      {book.format === 'epub' ? (
        <EpubReader {...props} startLocation={cfiOrNull(start.location)} />
      ) : (
        <PdfReader {...props} startPage={locationPage(parseLocation(start.location)) ?? 1} />
      )}
    </Suspense>
  );
}

/** `?page=N` atau `?loc=epubcfi(...)` dari tautan catatan/highlight. */
function requestedStart(params: URLSearchParams): string | null {
  const page = Number(params.get('page'));
  if (Number.isInteger(page) && page > 0) return `page:${String(page)}`;
  return cfiOrNull(params.get('loc'));
}

function cfiOrNull(location: string | null): string | null {
  return parseLocation(location)?.kind === 'cfi' ? location : null;
}

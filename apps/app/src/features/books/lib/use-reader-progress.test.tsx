import { LazyBreakerDb } from '@lazy-breaker/db';
import {
  FakeAdminRemote,
  FakeAssistantRemote,
  FakeAvatarStorage,
  FakeNotebookFiles,
  FakeCoachRemote,
  FakeGateway,
  FakeSpaceRealtime,
  FakeSpacesRemote,
  FakeWhiteboardRemote,
} from '@lazy-breaker/db/testing';
import { createPlatform } from '@lazy-breaker/platform';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataProvider } from '@/app/data/DataProvider';
import { Providers } from '@/app/Providers';
import { createQueryClient } from '@/app/query-client';
import { createFakeBookServices } from '@/test/fake-books';
import { FakeAuth } from '@/test/fake-auth';
import { seedProfile, TEST_USER } from '@/test/render-app';
import { useReaderProgress, type ReaderPosition } from './use-reader-progress';

const BOOK = '0193a3b0-0000-7000-8000-000000000201';
let n = 0;
let db: LazyBreakerDb;
let wrapper: ({ children }: { children: ReactNode }) => ReactNode;

beforeEach(async () => {
  db = new LazyBreakerDb(`lb-reader-progress-${String(++n)}`);
  await db.open();
  await seedProfile(db, TEST_USER, true);
  const gateway = new FakeGateway({ userId: TEST_USER });
  gateway.setOnline(false);
  const services = {
    auth: new FakeAuth({ userId: TEST_USER, email: 'okta@test.local' }),
    db,
    gateway,
    books: createFakeBookServices(),
    whiteboards: new FakeWhiteboardRemote({ userId: TEST_USER }),
    spaces: new FakeSpacesRemote(),
    realtime: new FakeSpaceRealtime(),
    coach: new FakeCoachRemote(),
    assistant: new FakeAssistantRemote(),
    admin: new FakeAdminRemote(),
    avatars: new FakeAvatarStorage(),
    notebookFiles: new FakeNotebookFiles(),
    cardFiles: new FakeNotebookFiles(),
    receipts: new FakeNotebookFiles(),
  };
  const platform = createPlatform('web');
  const client = createQueryClient();
  wrapper = ({ children }) => (
    <Providers platform={platform} queryClient={client}>
      <DataProvider services={services} syncIntervalMs={0}>
        {children}
      </DataProvider>
    </Providers>
  );
  // setImmediate & queueMicrotask tetap asli: IndexedDB tiruan memakainya untuk menutup transaksi
  // (kalau dipalsukan muncul TransactionInactiveError di tes lain yang berjalan bersamaan).
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
  });
});

afterEach(() => {
  vi.useRealTimers();
});

const at = (location: string, percent: number): ReaderPosition => ({
  location,
  percent,
  isLast: false,
});

function renderProgress(initialLocation: string | null, position: ReaderPosition | null) {
  return renderHook(
    (props: { position: ReaderPosition | null }) =>
      useReaderProgress({
        bookId: BOOK,
        initialLocation,
        position: props.position,
        bookmark: null,
        advance: () => null,
      }),
    { wrapper, initialProps: { position } },
  );
}

const progressRows = () => db.rows('reading_progress').toArray();

/** Sesi & repositori siap (id perangkat terisi setelah sesi termuat dan baris perangkat ditulis). */
async function ready(view: ReturnType<typeof renderProgress>) {
  await waitFor(() => expect(view.result.current.deviceId.current).not.toBeNull());
}

describe('useReaderProgress', () => {
  it('buku yang baru dibuka (posisi awal dari reader) tidak dicatat sebagai mulai dibaca', async () => {
    const view = renderProgress(null, at('epubcfi(/6/2!/4)', 0));
    await ready(view);
    await act(() => vi.advanceTimersByTimeAsync(6_000));
    view.unmount();
    await act(() => vi.advanceTimersByTimeAsync(100));

    expect(await progressRows()).toEqual([]);
  });

  it('setelah pembaca berpindah dari posisi awal, progres disimpan', async () => {
    const view = renderProgress(null, at('epubcfi(/6/2!/4)', 0));
    await ready(view);
    view.rerender({ position: at('epubcfi(/6/8!/4)', 12) });
    await act(() => vi.advanceTimersByTimeAsync(6_000));

    await waitFor(async () => {
      expect((await progressRows())[0]).toMatchObject({
        book_id: BOOK,
        location: 'epubcfi(/6/8!/4)',
        percent: 12,
      });
    });
  });
});

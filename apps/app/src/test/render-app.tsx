import { createPlatform, type Platform, type PlatformKind } from '@lazy-breaker/platform';
import { LazyBreakerDb, markPulledOnce } from '@lazy-breaker/db';
import {
  FakeAdminRemote,
  FakeAssistantRemote,
  FakeAvatarStorage,
  FakeCoachRemote,
  FakeGateway,
  FakeNotebookFiles,
  FakeSpaceRealtime,
  FakeSpacesRemote,
  FakeWhiteboardRemote,
} from '@lazy-breaker/db/testing';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import type { Session } from '@/app/data/auth-service';
import { DataProvider } from '@/app/data/DataProvider';
import type { Services } from '@/app/data/services';
import { Providers } from '@/app/Providers';
import { createQueryClient } from '@/app/query-client';
import { routes } from '@/app/router';
import { FakeAuth } from './fake-auth';
import { FakeIdle } from './fake-idle';
import { createFakeBookServices, type FakeBookStorage, type FakeCatalog } from './fake-books';

export const TEST_USER = '11111111-1111-4111-8111-111111111111';
/** Ruang Pribadi TEST_USER (server membuatnya saat pendaftaran, About #72). */
export const TEST_SPACE = '33333333-3333-4333-8333-333333333333';
const TS = '2026-12-01T00:00:00.000Z';

let dbCount = 0;

export interface RenderAppOptions {
  kind?: PlatformKind;
  /** Default: masuk sebagai TEST_USER yang sudah selesai onboarding. `null` = belum masuk. */
  session?: Session | null;
  onboarded?: boolean;
  platform?: Platform;
  /** Kirim perubahan otomatis seperti di aplikasi (default mati supaya tes tidak bergantung waktu). */
  autoSync?: boolean;
  /** Perangkat baru: profil sudah tiba, tabel lain belum selesai diunduh. */
  firstDownload?: boolean;
  /** Dijalankan sebelum aplikasi tampil (mis. `gateway.setOnline(false)`). */
  setupGateway?: (gateway: FakeGateway) => void;
  /** Atur Storage/katalog palsu sebelum render (mis. `catalog.admin = true`). */
  setupBooks?: (books: { storage: FakeBookStorage; catalog: FakeCatalog }) => void;
  /** Atur layanan ruang tim palsu sebelum render (undangan, nama anggota). */
  setupSpaces?: (spaces: FakeSpacesRemote) => void;
  /** Atur Edge Function Coach palsu sebelum render. */
  setupCoach?: (coach: FakeCoachRemote) => void;
  /** Atur Asisten palsu sebelum render (jawaban, jatah). */
  setupAssistant?: (assistant: FakeAssistantRemote) => void;
  /** Atur Kelola Pengguna palsu sebelum render (daftar akun). */
  setupAdmin?: (admin: FakeAdminRemote) => void;
}

export interface RenderedApp {
  auth: FakeAuth;
  db: LazyBreakerDb;
  gateway: FakeGateway;
  books: { storage: FakeBookStorage; catalog: FakeCatalog };
  whiteboards: FakeWhiteboardRemote;
  spaces: FakeSpacesRemote;
  realtime: FakeSpaceRealtime;
  coach: FakeCoachRemote;
  assistant: FakeAssistantRemote;
  admin: FakeAdminRemote;
  avatars: FakeAvatarStorage;
  notebookFiles: FakeNotebookFiles;
  cardFiles: FakeNotebookFiles;
  receipts: FakeNotebookFiles;
  platform: Platform;
  /** Idle palsu (hanya bila `platform` tidak diberikan). */
  idle: FakeIdle;
  router: ReturnType<typeof createMemoryRouter>;
}

/** Profil & settings lokal seolah sudah tersinkron dari server. */
export async function seedProfile(db: LazyBreakerDb, userId: string, onboarded: boolean) {
  await markPulledOnce(db);
  await db.rows('profiles').put({
    id: userId,
    display_name: 'Okta',
    avatar_path: null,
    headline: null,
    bio: null,
    cover: 'charcoal',
    show_stats: false,
    timezone: 'Asia/Jakarta',
    locale: 'id',
    day_start_time: '04:00:00',
    latitude: null,
    longitude: null,
    city: null,
    onboarding_completed: onboarded,
    created_at: TS,
    updated_at: TS,
  });
  await db.rows('spaces').put({
    id: userId === TEST_USER ? TEST_SPACE : crypto.randomUUID(),
    user_id: userId,
    kind: 'personal',
    name: 'Ruang Pribadi',
    color: null,
    settings: {},
    created_at: TS,
    updated_at: TS,
    deleted_at: null,
  });
  await db.rows('user_settings').put({
    user_id: userId,
    schedule: {},
    guard: {},
    productivity: {},
    wakeup: {},
    coach: {},
    ui: {},
    finance: {},
    assistant: {},
    created_at: TS,
    updated_at: TS,
  });
}

export async function renderApp(path: string, options: RenderAppOptions = {}) {
  const session =
    options.session === undefined
      ? { userId: TEST_USER, email: 'okta@test.local' }
      : options.session;
  const db = new LazyBreakerDb(`lb-app-test-${String(++dbCount)}`);
  await db.open();
  if (session) await seedProfile(db, session.userId, options.onboarded ?? true);
  if (options.firstDownload) await db.kv.clear();

  const auth = new FakeAuth(session);
  const gateway = new FakeGateway({ userId: session?.userId ?? TEST_USER });
  options.setupGateway?.(gateway);
  const idle = new FakeIdle();
  const platform = options.platform ?? { ...createPlatform(options.kind ?? 'web'), idle };
  const books = createFakeBookServices();
  options.setupBooks?.(books);
  const whiteboards = new FakeWhiteboardRemote({ userId: session?.userId ?? TEST_USER });
  const spaces = new FakeSpacesRemote();
  options.setupSpaces?.(spaces);
  const realtime = new FakeSpaceRealtime();
  const coach = new FakeCoachRemote();
  options.setupCoach?.(coach);
  const assistant = new FakeAssistantRemote();
  options.setupAssistant?.(assistant);
  const admin = new FakeAdminRemote();
  options.setupAdmin?.(admin);
  const avatars = new FakeAvatarStorage();
  const notebookFiles = new FakeNotebookFiles();
  const cardFiles = new FakeNotebookFiles();
  const receipts = new FakeNotebookFiles();
  const services: Services = {
    auth,
    db,
    gateway,
    books,
    whiteboards,
    spaces,
    realtime,
    coach,
    assistant,
    admin,
    avatars,
    notebookFiles,
    cardFiles,
    receipts,
  };
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  const view = render(
    <Providers platform={platform} queryClient={createQueryClient()}>
      <DataProvider services={services} syncIntervalMs={options.autoSync ? 30_000 : 0}>
        <RouterProvider router={router} />
      </DataProvider>
    </Providers>,
  );
  const app: RenderedApp = {
    auth,
    db,
    gateway,
    books,
    whiteboards,
    spaces,
    realtime,
    coach,
    assistant,
    admin,
    avatars,
    notebookFiles,
    cardFiles,
    receipts,
    platform,
    idle,
    router,
  };
  return { ...view, ...app };
}

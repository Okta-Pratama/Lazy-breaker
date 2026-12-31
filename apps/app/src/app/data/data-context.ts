import type {
  AdminRemote,
  AssistantRemote,
  AvatarStorage,
  CoachRemote,
  LazyBreakerDb,
  NotebookFileStorage,
  SpaceRealtime,
  SpacesRemote,
  SyncEngine,
  WhiteboardRemote,
} from '@lazy-breaker/db';
import { createContext, useContext } from 'react';
import type { AuthService, Session } from './auth-service';
import type { BookServices } from './services';

export interface DataContextValue {
  auth: AuthService;
  db: LazyBreakerDb;
  engine: SyncEngine;
  books: BookServices;
  whiteboards: WhiteboardRemote;
  spaces: SpacesRemote;
  realtime: SpaceRealtime;
  coach: CoachRemote;
  assistant: AssistantRemote;
  admin: AdminRemote;
  avatars: AvatarStorage;
  notebookFiles: NotebookFileStorage;
  cardFiles: NotebookFileStorage;
  receipts: NotebookFileStorage;
  /** `undefined` = masih membaca sesi tersimpan. */
  session: Session | null | undefined;
  /** Hapus data lokal + keluar (01-arsitektur §5). */
  signOut: () => Promise<void>;
}

export const DataContext = createContext<DataContextValue | null>(null);

export function useData(): DataContextValue {
  const value = useContext(DataContext);
  if (!value) throw new Error('useData harus dipakai di dalam <DataProvider>');
  return value;
}

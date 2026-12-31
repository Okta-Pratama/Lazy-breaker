export {
  hasPulledOnce,
  inSpaceTables,
  LazyBreakerDb,
  markPulledOnce,
  type DeadEntry,
  type KvEntry,
  type NotebookFileCache,
  type OutboxEntry,
  type SyncCursor,
  type WhiteboardDraft,
  type WhiteboardFileCache,
  type WhiteboardFrameCache,
  type WhiteboardSceneCache,
} from './local/database';
export { enqueue, hasPending, onLocalChange } from './local/outbox';
export { pushOrder, tableMeta, type TableMeta } from './local/table-meta';
export {
  GatewayNetworkError,
  spaceColumn,
  type PullCursor,
  type PullFilter,
  type PushResult,
  type RemoteGateway,
  type Row,
} from './sync/gateway';
export {
  SyncEngine,
  type SpaceEvent,
  type SyncEngineOptions,
  type SyncReport,
  type SyncState,
  type SyncStatus,
} from './sync/engine';
export {
  createRepository,
  RepositoryNotFoundError,
  RepositoryValidationError,
  type CreateInput,
  type CreateOptions,
  type Repository,
  type RepositoryDeps,
  type UpdatePatch,
} from './repo/repository';
export { runUndoable } from './repo/undo';
export { useLiveRows } from './repo/use-live-rows';
export {
  createSupabaseClient,
  type LbSupabaseClient,
  type SupabaseConfig,
} from './remote/supabase-client';
export { classifyFailure, SupabaseGateway } from './remote/supabase-gateway';
export {
  BOOK_COVERS_BUCKET,
  BOOK_FILES_BUCKET,
  BOOK_MIME,
  BookStorageError,
  catalogCoverPath,
  catalogFilePath,
  classifyStorageError,
  SupabaseBookStorage,
  type BookStorage,
  type BookStorageErrorCode,
} from './remote/book-storage';
export { AVATARS_BUCKET, SupabaseAvatarStorage, type AvatarStorage } from './remote/avatar-storage';
export {
  CARD_FILES_BUCKET,
  NOTEBOOK_FILES_BUCKET,
  SPACE_RECEIPTS_BUCKET,
  SupabaseNotebookFiles,
  type NotebookFileStorage,
} from './remote/notebook-files';
export {
  CatalogError,
  RLS_DENIED,
  SupabaseBookCatalog,
  type BookCatalog,
} from './remote/book-catalog';
export {
  BLB_MIME,
  classifyRpcError,
  scenePath,
  SupabaseWhiteboardRemote,
  WHITEBOARD_FILES_BUCKET,
  WhiteboardRemoteError,
  type SaveWhiteboardInput,
  type WhiteboardRemote,
  type WhiteboardRemoteErrorCode,
  type WhiteboardServerMeta,
} from './remote/whiteboard-remote';
export {
  createWhiteboardSaver,
  type DraftRescue,
  type FlushResult,
  type MergedScene,
  type SceneMergeResult,
  type WhiteboardSaver,
  type WhiteboardSaverDeps,
  thumbnailPath,
} from './whiteboard/saver';
export {
  blobToDataUrl,
  createWhiteboardImages,
  imagePath,
  type WhiteboardImages,
} from './whiteboard/images';
export {
  createWhiteboardFrames,
  frameCacheKey,
  type FrameTheme,
  type WhiteboardFrames,
} from './whiteboard/frames';
export {
  classifySpacesError,
  SpacesRemoteError,
  SupabaseSpacesRemote,
  type CreateInviteInput,
  type MemberProfile,
  type MemberProfileDetail,
  type SpacesRemote,
  type SpacesRemoteErrorCode,
} from './remote/spaces-remote';
export { discardDead, retryDead } from './sync/dead-letter';
export {
  changedRow,
  parsePresenceState,
  PERSONAL_REALTIME_TABLES,
  personalSubscriptions,
  SPACE_REALTIME_TABLES,
  SupabaseSpaceRealtime,
  type ChangedRow,
  type OwnChangeHandlers,
  type SpaceLive,
  type SpaceLiveHandlers,
  type SpaceRealtime,
} from './remote/space-realtime';
export {
  classifyCoachReply,
  SupabaseCoachRemote,
  type CoachRemote,
  type CoachRequestResult,
} from './remote/coach-remote';
export {
  classifyAssistantReply,
  SupabaseAssistantRemote,
  type AssistantAnswer,
  type AssistantRemote,
} from './remote/assistant-remote';
export {
  AdminError,
  SupabaseAdminRemote,
  type AdminErrorReason,
  type AdminRemote,
  type UserQuery,
} from './remote/admin-remote';
export type { Database } from './database.types';

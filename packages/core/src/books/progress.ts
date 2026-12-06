/** Persen dibaca untuk PDF: halaman yang sedang dibuka ÷ total halaman, 2 desimal (kolom numeric(5,2)). */
export function pdfProgress(page: number, totalPages: number): number {
  if (!(totalPages > 0)) return 0;
  const percent = (page / totalPages) * 100;
  return Math.round(Math.min(100, Math.max(0, percent)) * 100) / 100;
}

/** Persen dibaca untuk EPUB dari pecahan posisi reader (0–1), 2 desimal. */
export function fractionProgress(fraction: number): number {
  if (!Number.isFinite(fraction)) return 0;
  const percent = Math.min(100, Math.max(0, fraction * 100));
  return Math.round(percent * 100) / 100;
}

export const FINISH_OFFER_PERCENT = 98;

/**
 * 07 §3.3: halaman terakhir menandai selesai otomatis; dari 98% ke atas pengguna
 * ditawari tombol "Tandai selesai" (EPUB jarang mencapai tepat 100%).
 */
export function finishState(percent: number, isLastPage: boolean): 'auto' | 'offer' | 'none' {
  if (isLastPage) return 'auto';
  return percent >= FINISH_OFFER_PERCENT ? 'offer' : 'none';
}

/**
 * Perilaku Insbook: bookmark yang sudah ada maju sendiri ke halaman terjauh yang dibaca.
 * Tanpa bookmark (null) tidak dibuat bookmark baru.
 */
export function advanceBookmark(bookmarkPage: number | null, page: number): number | null {
  if (bookmarkPage === null) return null;
  return page > bookmarkPage ? page : bookmarkPage;
}

export interface SyncedPosition {
  location: string | null;
  percent: number;
  /** Perangkat yang terakhir menulis `reading_progress`; null untuk data lama. */
  deviceId: string | null;
}

export interface OwnPosition {
  location: string;
  percent: number;
}

export interface ResumeDecision {
  /** Lokasi untuk membuka buku; null = halaman pertama. */
  start: string | null;
  /** Tawaran "Lanjutkan dari … (dibaca di perangkat lain)". */
  offer: SyncedPosition | null;
}

/**
 * Memutuskan posisi awal reader (07 §3.3).
 * `synced` adalah baris `reading_progress` (sudah tersinkron, jadi bisa ditulis perangkat lain);
 * `own` adalah posisi terakhir yang ditulis perangkat ini sendiri, disimpan lokal.
 * Tawaran hanya muncul jika perangkat lain membaca lebih jauh, supaya pengguna tidak
 * dilempar diam-diam ke halaman yang dibaca di perangkat lain.
 */
export function resolveResume(input: {
  synced: SyncedPosition | null;
  own: OwnPosition | null;
  thisDeviceId: string;
}): ResumeDecision {
  const { synced, own, thisDeviceId } = input;
  const syncedLocation = synced?.location ?? null;

  if (!synced || syncedLocation === null) return { start: own?.location ?? null, offer: null };
  if (!own || synced.deviceId === thisDeviceId) return { start: syncedLocation, offer: null };
  if (synced.percent > own.percent) return { start: own.location, offer: synced };
  return { start: own.location, offer: null };
}

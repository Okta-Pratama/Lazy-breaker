export type FocusView = 'schedule' | 'boards' | 'books';

export const FOCUS_VIEWS: readonly FocusView[] = ['schedule', 'boards', 'books'];

/** Alamat tab lama: timer kini ada di tab Tugas (About #243), papan tulis di Buku (About #166). */
const MOVED: Readonly<Record<string, FocusView>> = { log: 'boards', whiteboards: 'books' };

/** Tab yang diminta alamatnya, termasuk alamat lama dari notifikasi dan layar blokir. */
export function focusViewOf(params: URLSearchParams): FocusView {
  // Layar blokir Android yang sudah terpasang mengirim `/focus?start=25` tanpa nama tab.
  if (params.has('start')) return 'boards';
  const asked = params.get('view') ?? '';
  return MOVED[asked] ?? FOCUS_VIEWS.find((v) => v === asked) ?? 'schedule';
}

/** Alamat satu bagian Produktif, dipakai sidebar. */
export function focusViewPath(view: FocusView): string {
  return `/focus${view === 'schedule' ? '' : `?view=${view}`}`;
}

export type TeamView = 'boards' | 'meetings' | 'books' | 'money';

export const TEAM_VIEWS: readonly TeamView[] = ['boards', 'meetings', 'books', 'money'];

/** Bagian halaman tim yang diminta alamatnya. */
export function teamViewOf(params: URLSearchParams): TeamView {
  const asked = params.get('view');
  return TEAM_VIEWS.find((v) => v === asked) ?? 'boards';
}

/** Alamat satu bagian halaman tim, dipakai sidebar. */
export function teamViewPath(teamId: string, view: TeamView): string {
  return `/spaces/${teamId}${view === 'boards' ? '' : `?view=${view}`}`;
}

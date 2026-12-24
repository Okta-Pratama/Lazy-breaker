export type FocusView = 'schedule' | 'log' | 'boards' | 'books' | 'team';

const PERSONAL: readonly FocusView[] = ['schedule', 'log', 'boards', 'books'];

export function focusViews(team: boolean): readonly FocusView[] {
  return team ? [...PERSONAL, 'team'] : PERSONAL;
}

/** Tab yang diminta alamatnya, termasuk alamat lama dari notifikasi dan layar blokir. */
export function focusViewOf(params: URLSearchParams, team: boolean): FocusView {
  // Layar blokir Android yang sudah terpasang mengirim `/focus?start=25` tanpa nama tab.
  if (params.has('start')) return 'log';
  const asked = params.get('view');
  if (asked === 'whiteboards') return 'books';
  return focusViews(team).find((v) => v === asked) ?? 'schedule';
}

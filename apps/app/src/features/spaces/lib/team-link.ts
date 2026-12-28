/** Alamat buku dan papan tulis ruang itu: halaman timnya, atau Produktif bila `teamId` kosong. */
export function booksHome(teamId: string | null | undefined): string {
  return teamId ? `/spaces/${teamId}?view=books` : '/focus?view=books';
}

/** Halaman tim dengan panel anggota dan pengaturannya terbuka (About #248). */
export function peopleHome(teamId: string): string {
  return `/spaces/${teamId}?panel=people`;
}

/** `view=people` adalah alamat lama, waktu Anggota masih berupa tab. */
export function isTeamPanelOpen(params: URLSearchParams): boolean {
  return params.get('panel') === 'people' || params.get('view') === 'people';
}

/** Alamat buku dan papan tulis ruang itu: halaman timnya, atau Produktif bila `teamId` kosong. */
export function booksHome(teamId: string | null | undefined): string {
  return teamId ? `/spaces/${teamId}?view=books` : '/focus?view=books';
}

/** Tab Anggota di halaman tim. */
export function peopleHome(teamId: string): string {
  return `/spaces/${teamId}?view=people`;
}

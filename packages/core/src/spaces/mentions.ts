/**
 * Sebutan anggota di komentar (`@nama`, 11-fitur-tim §4). Nama anggota boleh berspasi
 * ("Budi Santoso"), jadi pencocokan memakai daftar anggota, bukan pola kata tunggal.
 */
export interface MentionCandidate {
  userId: string;
  name: string;
}

/** Karakter yang dianggap bagian kata (huruf/angka Unicode, garis bawah). */
const WORD = /[\p{L}\p{N}_]/u;

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && WORD.test(ch);
}

/**
 * Id anggota yang disebut di `body`, urut kemunculan, tanpa duplikat. `@` harus di awal kata
 * (bukan email), dan nama harus berakhir di batas kata. Nama terpanjang yang cocok menang.
 */
export function extractMentions(body: string, members: readonly MentionCandidate[]): string[] {
  const sorted = members
    .filter((m) => m.name.trim().length > 0)
    .map((m) => ({ ...m, lower: m.name.trim().toLocaleLowerCase('id') }))
    .sort((a, b) => b.lower.length - a.lower.length);
  const text = body.toLocaleLowerCase('id');
  const found: string[] = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] !== '@' || isWordChar(text[i - 1])) continue;
    const match = sorted.find(
      (m) => text.startsWith(m.lower, i + 1) && !isWordChar(text[i + 1 + m.lower.length]),
    );
    if (match && !found.includes(match.userId)) found.push(match.userId);
  }
  return found;
}

/** `@kata` yang sedang diketik tepat sebelum kursor (untuk menampilkan saran anggota). */
export function findMentionQuery(
  text: string,
  caret: number,
): { start: number; query: string } | null {
  let i = caret - 1;
  while (i >= 0 && isWordChar(text[i])) i -= 1;
  if (i < 0 || text[i] !== '@' || isWordChar(text[i - 1])) return null;
  return { start: i, query: text.slice(i + 1, caret) };
}

/** Ganti `@query` (dari `start` sampai `caret`) dengan `@Nama `; kursor diletakkan setelahnya. */
export function insertMention(
  text: string,
  start: number,
  caret: number,
  name: string,
): { text: string; caret: number } {
  const before = text.slice(0, start);
  const after = text.slice(caret);
  const mention = `@${name}`;
  const spaced = after.startsWith(' ') ? mention : `${mention} `;
  return { text: before + spaced + after, caret: before.length + mention.length + 1 };
}

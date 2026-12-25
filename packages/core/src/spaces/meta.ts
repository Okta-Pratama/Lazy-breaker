/**
 * Data tampilan ruang tim (11-fitur-tim §3): inisial, warna, nama, tautan undangan, dan kode
 * error dari server.
 */

/** Palet warna ruang: senada dengan tema minimalis aplikasi (About #84), kontras dengan teks putih. */
export const SPACE_COLORS = [
  '#3F3A36',
  '#6B5E53',
  '#8C6A4F',
  '#5F6F52',
  '#4F6D7A',
  '#6C5B7B',
  '#9A5B4F',
  '#7A6A3A',
] as const;

/** Dua huruf dari dua kata pertama ("Tim Desain" → "TD"), atau dua huruf pertama satu kata. */
export function spaceInitials(name: string): string {
  const words = name
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((w) => w.length > 0);
  const [first, second] = words;
  if (!first) return '?';
  const letters = second ? `${first[0] ?? ''}${second[0] ?? ''}` : first.slice(0, 2);
  return letters.toLocaleUpperCase('id');
}

/**
 * Nama untuk menyapa seseorang: kata pertamanya, atau lebih bila awalnya hanya gelar atau inisial
 * ("M. Rizki Ramadhan" → "M. Rizki").
 */
export function callName(name: string): string {
  const words = name.trim().split(/\s+/);
  const real = words.findIndex((w) => !w.endsWith('.') && w.length > 2);
  return (real < 0 ? words : words.slice(0, real + 1)).join(' ');
}

/** Warna bawaan yang stabil per ruang (hash sederhana dari id). */
export function defaultSpaceColor(spaceId: string): string {
  let hash = 0;
  for (const ch of spaceId) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return SPACE_COLORS[hash % SPACE_COLORS.length] ?? SPACE_COLORS[0];
}

/** Nama ruang yang dirapikan, atau null bila kosong / lebih dari 60 karakter (batas database). */
export function normalizeSpaceName(input: string): string | null {
  const name = input.trim().replace(/\s+/g, ' ');
  return name.length >= 1 && name.length <= 60 ? name : null;
}

export function inviteLink(origin: string, token: string): string {
  return `${origin.replace(/\/+$/, '')}/invite/${token}`;
}

/** Undangan yang masih bisa dipakai: belum lewat dan belum habis (sekali pakai = sudah diterima). */
export function isInviteWaiting(
  invite: { expires_at: string; max_uses: number | null; used_count: number },
  now: Date,
): boolean {
  if (new Date(invite.expires_at) <= now) return false;
  return invite.max_uses === null || invite.used_count < invite.max_uses;
}

const TOKEN = /^[0-9a-f]{48}$/;

/** Token undangan dari token mentah atau tautan `/invite/{token}` (mis. ditempel dari WhatsApp). */
export function parseInviteToken(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (TOKEN.test(trimmed)) return trimmed;
  const match = /\/invite\/([0-9a-f]+)/.exec(trimmed);
  const token = match?.[1];
  return token && TOKEN.test(token) ? token : null;
}

/** Kode error ruang tim yang dikenal UI (dari `raise exception` di migration 5B). */
export const SPACE_ERROR_CODES = [
  'SPACE_INVITE_NOT_FOUND',
  'SPACE_INVITE_EXPIRED',
  'SPACE_INVITE_REVOKED',
  'SPACE_INVITE_USED_UP',
  'SPACE_INVITE_WRONG_EMAIL',
  'SPACE_ADMIN_ONLY',
  'SPACE_OWNER_ONLY',
  'SPACE_ROLE_TOO_HIGH',
  'SPACE_MEMBER_PROTECTED',
  'SPACE_OWNER_VIA_TRANSFER',
  'SPACE_DELETE_OWNER_ONLY',
  'SPACE_NEW_OWNER_INVALID',
  'OWNER_MUST_TRANSFER',
  'CARD_ASSIGNEE_NOT_MEMBER',
] as const;
export type SpaceErrorCode = (typeof SPACE_ERROR_CODES)[number] | 'unknown';

export function spaceErrorCode(message: string | null | undefined): SpaceErrorCode {
  if (!message) return 'unknown';
  // Kode terpanjang dulu, supaya awalan yang sama tidak salah tangkap.
  const sorted = [...SPACE_ERROR_CODES].sort((a, b) => b.length - a.length);
  return sorted.find((code) => message.includes(code)) ?? 'unknown';
}

/**
 * Id notifikasi sistem (bilangan bulat positif 31-bit, syarat Android) dari id baris riwayat.
 * FNV-1a: stabil antarperangkat, sehingga notifikasi yang sama menimpa, bukan menumpuk.
 */
export function notificationIdFor(rowId: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < rowId.length; i += 1) {
    hash ^= rowId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash & 0x7fffffff || 1;
}

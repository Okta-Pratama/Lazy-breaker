import { addDays, daysBetween, type LocalDay } from '../time';

/** Jumlah terbesar yang diterima formulir Keuangan (12 angka). */
export const MAX_DRAFT_AMOUNT = 999_999_999_999;
export const MAX_DRAFT_NOTE = 200;
/** Sama dengan formulir uang keluar: setahun ke belakang. */
const OLDEST_DAYS = 366;

/** Rancangan catatan uang. Belum tersimpan sampai pengguna menekan Simpan. */
export interface MoneyDraft {
  kind: 'out' | 'in';
  amount: number;
  note: string;
  /** Pos yang ditebak; `null` = pengguna yang memilih. Selalu `null` untuk uang masuk. */
  pocketId: string | null;
  day: LocalDay;
  salary: boolean;
}

export function isRealDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
}

/** Tanggal catatan: hari ini atau setahun ke belakang. Struk bertanggal besok berarti salah baca. */
export function isDraftDay(day: string, today: LocalDay): boolean {
  if (!isRealDay(day)) return false;
  return day <= today && daysBetween(day, today) <= OLDEST_DAYS;
}

/** Tanggal `date` yang terakhir lewat (atau hari ini); `null` bila tidak ada di bulan itu. */
export function lastDayOfMonthNumber(date: number, today: LocalDay): LocalDay | null {
  if (date < 1 || date > 31) return null;
  const pad = String(date).padStart(2, '0');
  const thisMonth = `${today.slice(0, 8)}${pad}`;
  if (isRealDay(thisMonth) && thisMonth <= today) return thisMonth;
  const lastMonth = `${addDays(`${today.slice(0, 8)}01`, -1).slice(0, 8)}${pad}`;
  return isRealDay(lastMonth) ? lastMonth : null;
}

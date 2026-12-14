/**
 * Periode keuangan = dari tanggal gajian sampai sehari sebelum gajian berikutnya (12 §2).
 * Tanggal gajian 29–31 di bulan yang lebih pendek memakai hari terakhir bulan itu.
 * Semua tanggal berupa hari lokal `YYYY-MM-DD`; fungsi murni (tanpa jam sistem).
 */
import { addDays, daysBetween } from '../time';

export interface FinancePeriod {
  /** Hari pertama (tanggal gajian). */
  start: string;
  /** Hari terakhir (inklusif). */
  end: string;
  /** Awal periode berikutnya. */
  next: string;
}

const pad = (n: number) => String(n).padStart(2, '0');

function assertPayday(payday: number): void {
  if (!Number.isInteger(payday) || payday < 1 || payday > 31) {
    throw new RangeError(`Tanggal gajian harus 1–31, bukan ${payday}`);
  }
}

/** Tanggal gajian efektif di bulan `month` (1–12). */
export function paydayIn(year: number, month: number, payday: number): string {
  assertPayday(payday);
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${pad(month)}-${pad(Math.min(payday, last))}`;
}

function shiftMonth(year: number, month: number, delta: number): [number, number] {
  const index = year * 12 + (month - 1) + delta;
  return [Math.floor(index / 12), (index % 12) + 1];
}

export function periodOf(day: string, payday: number): FinancePeriod {
  assertPayday(payday);
  const [y, m] = day.split('-').map(Number) as [number, number];
  const thisMonth = paydayIn(y, m, payday);
  const [sy, sm] = day >= thisMonth ? [y, m] : shiftMonth(y, m, -1);
  const start = paydayIn(sy, sm, payday);
  const next = paydayIn(...shiftMonth(sy, sm, 1), payday);
  return { start, end: addDays(next, -1), next };
}

export function previousPeriodStart(start: string, payday: number): string {
  return periodOf(addDays(start, -1), payday).start;
}

/** Jumlah hari tersisa di periode, termasuk `today`. */
export function daysLeftInPeriod(today: string, payday: number): number {
  return daysBetween(today, periodOf(today, payday).next);
}

/** Gaji yang masuk sampai 7 hari sebelum gajian dianggap gaji periode berikutnya (cair lebih awal). */
export const EARLY_SALARY_DAYS = 7;

/** Periode tempat gaji yang diterima pada `receivedOn` dihitung. */
export function salaryPeriodStart(receivedOn: string, payday: number): string {
  const period = periodOf(receivedOn, payday);
  return daysBetween(receivedOn, period.next) <= EARLY_SALARY_DAYS ? period.next : period.start;
}
